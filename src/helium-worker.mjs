import { randomUUID } from 'node:crypto';
import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, rmSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import { FIXED_PREDICT_MODEL } from './config-store.mjs';
import {
  LEDGER_FILE,
  LEDGER_LOCK_FILE,
  resolveCliAppDataDir,
  UUID_RE,
  WORKER_CWD_DIR,
} from './paths.mjs';
import {
  atomicWriteFileSync,
  buildAgySpawnSpec,
  ensureDirSync,
  isPidAlive,
  spawnChecked,
  terminateProcessTree,
  withFileLockSync,
} from './platform-helpers.mjs';

const MAX_STDERR_BYTES = 8 * 1024;
const PREDICT_TIMEOUT_MS = 18_000;
const POLISH_TIMEOUT_MS = 28_000;
const HANDOFF_TIMEOUT_MS = 45_000;
const STANDBY_IDLE_TIMEOUT_MS = 120_000;
const PREWARM_MIN_INTERVAL_MS = 3_000;
const SPAWN_ERROR_COOLDOWN_MS = 60_000;
const CLEAN_RETRY_DELAY_MS = 3_000;
const COMPOSER_PROMPT_FINGERPRINTS = [
  '你是 Antigravity 对话输入框的下一步意图预测器',
  '将下方口语草稿改写为清晰、精炼、可直接执行的中文指令',
  '你是开发会话交接摘要生成器',
];

function isPathInsideDir(targetPath, baseDir) {
  const base = resolve(baseDir);
  const target = resolve(targetPath);
  const prefix = base.endsWith(sep) ? base : `${base}${sep}`;
  return target.startsWith(prefix);
}

function readFileHeadUtf8(filePath, maxBytes = 4096) {
  let fd = -1;
  try {
    fd = openSync(filePath, 'r');
    const buf = Buffer.alloc(maxBytes);
    const bytesRead = readSync(fd, buf, 0, maxBytes, 0);
    return buf.subarray(0, bytesRead).toString('utf8');
  } catch {
    return '';
  } finally {
    if (fd >= 0) {
      try {
        closeSync(fd);
      } catch {
        // 忽略关闭异常
      }
    }
  }
}

export function purgeCliConversationArtifacts(conversationId, { cliDataDir = resolveCliAppDataDir() } = {}) {
  const cid = String(conversationId || '').trim();
  if (!UUID_RE.test(cid) || !cliDataDir || !existsSync(cliDataDir)) {
    return true;
  }
  let allRemoved = true;

  const brainDir = join(cliDataDir, 'brain', cid);
  if (isPathInsideDir(brainDir, cliDataDir) && existsSync(brainDir)) {
    try {
      rmSync(brainDir, { recursive: true, force: true });
    } catch {
      allRemoved = false;
    }
    if (existsSync(brainDir)) {
      allRemoved = false;
    }
  }

  for (const sub of ['presence', 'annotations', 'implicit']) {
    const subDir = join(cliDataDir, sub);
    if (!existsSync(subDir)) continue;
    let entries;
    try {
      entries = readdirSync(subDir);
    } catch {
      continue;
    }
    const cidLower = cid.toLowerCase();
    for (const name of entries) {
      const nameLower = name.toLowerCase();
      if (nameLower !== cidLower && !nameLower.startsWith(`${cidLower}.`) && !nameLower.startsWith(`${cidLower}-`)) {
        continue;
      }
      const target = join(subDir, name);
      if (!isPathInsideDir(target, subDir)) continue;
      try {
        rmSync(target, { recursive: true, force: true });
      } catch {
        allRemoved = false;
      }
      if (existsSync(target)) {
        allRemoved = false;
      }
    }
  }

  return allRemoved;
}

export function sweepOrphanComposerBrainDirs({
  cliDataDir = resolveCliAppDataDir(),
  activeConversationIds = new Set(),
} = {}) {
  if (!cliDataDir) return { scanned: 0, removed: 0, failed: 0 };
  const brainRoot = join(cliDataDir, 'brain');
  if (!existsSync(brainRoot)) return { scanned: 0, removed: 0, failed: 0 };

  const convsDir = join(cliDataDir, 'conversations');
  let entries;
  try {
    entries = readdirSync(brainRoot);
  } catch {
    return { scanned: 0, removed: 0, failed: 0 };
  }

  let scanned = 0;
  let removed = 0;
  let failed = 0;
  for (const name of entries) {
    if (!UUID_RE.test(name)) continue;
    if (activeConversationIds.has(name)) continue;
    if (existsSync(join(convsDir, `${name}.db`))) continue;
    const transcriptPath = join(brainRoot, name, '.system_generated', 'logs', 'transcript.jsonl');
    if (!existsSync(transcriptPath)) continue;
    scanned += 1;
    const head = readFileHeadUtf8(transcriptPath, 4096);
    if (!COMPOSER_PROMPT_FINGERPRINTS.some((fp) => head.includes(fp))) continue;
    if (purgeCliConversationArtifacts(name, { cliDataDir })) {
      removed += 1;
    } else {
      failed += 1;
    }
  }

  return { scanned, removed, failed };
}

function readLedgerRaw(ledgerFile) {
  try {
    if (!existsSync(ledgerFile)) return [];
    const parsed = JSON.parse(readFileSync(ledgerFile, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export class SessionLedger {
  constructor({ ledgerFile = LEDGER_FILE, lockFile = LEDGER_LOCK_FILE, platform = process.platform } = {}) {
    this.ledgerFile = ledgerFile;
    this.lockFile = lockFile;
    this.platform = platform;
  }

  _mutate(fn) {
    return withFileLockSync(this.lockFile, () => {
      const items = readLedgerRaw(this.ledgerFile);
      const next = fn(items);
      atomicWriteFileSync(this.ledgerFile, `${JSON.stringify(next, null, 2)}\n`, 'utf8', {
        platform: this.platform,
      });
      return next;
    });
  }

  markActive(conversationId, pid, task) {
    const cid = String(conversationId || '').trim();
    if (!cid) return;
    this._mutate((items) => {
      const filtered = items.filter((item) => item.conversationId !== cid);
      filtered.push({
        conversationId: cid,
        pid: Number(pid) || 0,
        task: String(task || 'unknown'),
        status: 'active',
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      });
      return filtered;
    });
  }

  markPendingClean(conversationId) {
    const cid = String(conversationId || '').trim();
    if (!cid) return;
    this._mutate((items) =>
      items.map((item) =>
        item.conversationId === cid
          ? { ...item, status: 'pending_clean', updatedAtMs: Date.now() }
          : item
      )
    );
  }

  remove(conversationId) {
    const cid = String(conversationId || '').trim();
    if (!cid) return;
    this._mutate((items) => items.filter((item) => item.conversationId !== cid));
  }

  listCleanable(isAliveFn = isPidAlive) {
    const items = readLedgerRaw(this.ledgerFile);
    return items.filter((item) => {
      if (!item?.conversationId) return false;
      const alive = item.pid > 0 ? isAliveFn(item.pid) : false;
      if (alive) return false;
      return item.status === 'pending_clean' || item.status === 'active';
    });
  }

  listAll() {
    return readLedgerRaw(this.ledgerFile);
  }
}

export function spawnAgyProcess(
  args,
  {
    task = 'internal',
    cwd = WORKER_CWD_DIR,
    env = process.env,
    platform = process.platform,
    binary = null,
    spawnFn = spawnChecked,
  } = {}
) {
  ensureDirSync(cwd);
  const spec = buildAgySpawnSpec(args, { env, platform, binary });
  const childEnv = {
    ...env,
    AGY_COMPOSER_PLUS_INTERNAL: '1',
    AGY_COMPOSER_PLUS_TASK: String(task),
  };
  return spawnFn(spec.command, spec.args, {
    cwd,
    env: childEnv,
    stdio: ['pipe', 'pipe', 'pipe'],
    detached: platform !== 'win32',
    ...spec.options,
  });
}

function attachNdjsonReader(stream, onMessage) {
  const decoder = new StringDecoder('utf8');
  let buffer = '';

  const flushLines = (final = false) => {
    const lines = buffer.split(/\r?\n/);
    buffer = final ? '' : lines.pop() || '';
    for (const raw of lines) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed);
        onMessage(parsed);
      } catch {
        // 忽略非 JSON 提示行
      }
    }
    if (final && buffer.trim()) {
      try {
        onMessage(JSON.parse(buffer.trim()));
      } catch {
        // 忽略末尾非 JSON 残片
      }
      buffer = '';
    }
  };

  stream.on('data', (chunk) => {
    buffer += decoder.write(chunk);
    flushLines(false);
  });
  stream.on('end', () => {
    buffer += decoder.end();
    flushLines(true);
  });
}

function attachBoundedStderr(stream) {
  let buf = '';
  stream.on('data', (chunk) => {
    buf += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk || '');
    if (buf.length > MAX_STDERR_BYTES) {
      buf = buf.slice(-MAX_STDERR_BYTES);
    }
  });
  return () => buf.trim();
}

export class HeliumInferenceManager {
  constructor({
    model = FIXED_PREDICT_MODEL,
    maxTurnsPerWorker = 20,
    idleTimeoutMs = 15 * 60 * 1000,
    workerCwd = WORKER_CWD_DIR,
    cliDataDir = resolveCliAppDataDir(),
    platform = process.platform,
    ledger = new SessionLedger(),
    spawnAgyFn = spawnAgyProcess,
    terminateFn = terminateProcessTree,
  } = {}) {
    if (model && model !== FIXED_PREDICT_MODEL) {
      throw new Error(`Unsupported inference model: ${model}`);
    }
    this.model = FIXED_PREDICT_MODEL;
    this.maxTurnsPerWorker = maxTurnsPerWorker;
    this.idleTimeoutMs = idleTimeoutMs;
    this.workerCwd = workerCwd;
    this.cliDataDir = cliDataDir;
    this.platform = platform;
    this.ledger = ledger;
    this.spawnAgyFn = spawnAgyFn;
    this.terminateFn = terminateFn;

    this.predictWorker = null;
    this.predictWorkerEpoch = 0;
    this.predictTail = Promise.resolve();
    this.standbyOneShot = null;
    this.activeOneShots = new Set();
    this.backgroundCleanups = new Set();
    this.rewarmTimers = new Set();
    this.lastPrewarmAtMs = 0;
    this.spawnCooldownUntilMs = 0;
    this.cleanPromise = null;
    this.cleanRequestedAgain = false;
    this.cleanRetryTimer = null;
    this.disposed = false;
  }

  _trackBackgroundTask(taskFn) {
    const p = Promise.resolve()
      .then(taskFn)
      .catch(() => {})
      .finally(() => {
        this.backgroundCleanups.delete(p);
      });
    this.backgroundCleanups.add(p);
    return p;
  }

  _scheduleEntryCleanup(entry, cliConversationId = '', { graceMs = 600 } = {}) {
    if (!entry) return Promise.resolve();
    if (entry.cleanupPromise) return entry.cleanupPromise;
    entry.closed = true;
    if (entry.idleTimer) {
      clearTimeout(entry.idleTimer);
      entry.idleTimer = null;
    }
    const p = this._trackBackgroundTask(async () => {
      try {
        await this.terminateFn(entry.child, { platform: this.platform, graceMs });
      } catch {
        // 终止异常交由账本后续清理
      }
      const finalCid = String(cliConversationId || entry.cliConversationId || '').trim();
      if (finalCid) {
        this.ledger.markPendingClean(finalCid);
        void this.drainCleanQueue();
      }
    });
    entry.cleanupPromise = p;
    return p;
  }

  updateOptions({ maxTurnsPerWorker, idleTimeoutMs } = {}) {
    if (Number.isFinite(maxTurnsPerWorker)) this.maxTurnsPerWorker = Math.max(1, maxTurnsPerWorker);
    if (Number.isFinite(idleTimeoutMs)) this.idleTimeoutMs = Math.max(60_000, idleTimeoutMs);
  }

  getStatus() {
    const w = this.predictWorker;
    return {
      model: this.model,
      predictWorkerActive: Boolean(w && !w.closed),
      predictBoundConversationId: w?.boundConversationId || '',
      predictWorkerCliConversationId: w?.cliConversationId || '',
      predictTurnsUsed: w?.turnsUsed || 0,
      maxTurnsPerWorker: this.maxTurnsPerWorker,
      pendingCleanCount: this.ledger.listAll().length,
    };
  }

  async _destroyPredictWorker(worker, reason = 'reset') {
    if (!worker || worker.destroying) return;
    worker.destroying = true;
    worker.closed = true;
    if (worker.idleTimer) {
      clearTimeout(worker.idleTimer);
      worker.idleTimer = null;
    }
    const cleanupPromise = this._trackBackgroundTask(async () => {
      await this.terminateFn(worker.child, { platform: this.platform });
      if (worker.cliConversationId) {
        this.ledger.markPendingClean(worker.cliConversationId);
      }
      void this.drainCleanQueue();
    });
    if (this.predictWorker === worker) {
      this.predictWorker = null;
    }
    if (worker.pending) {
      const p = worker.pending;
      worker.pending = null;
      clearTimeout(p.timer);
      p.reject(new Error(`Predict worker closed: ${reason}`));
    }
    await cleanupPromise;
  }

  async resetPredictWorker(reason = 'manual') {
    const cur = this.predictWorker;
    if (cur) {
      await this._destroyPredictWorker(cur, reason);
    }
  }

  _startPredictWorkerFor(boundConversationId) {
    this.predictWorkerEpoch += 1;
    const epoch = this.predictWorkerEpoch;
    const args = [
      '--model',
      this.model,
      '--disable-slash-commands',
      '--input-format',
      'stream-json',
      '--output-format',
      'stream-json',
    ];
    const child = this.spawnAgyFn(args, {
      task: 'predict',
      cwd: this.workerCwd,
      platform: this.platform,
    });

    const getStderr = attachBoundedStderr(child.stderr);
    const worker = {
      epoch,
      boundConversationId,
      child,
      pid: child.pid || 0,
      cliConversationId: '',
      turnsUsed: 0,
      closed: false,
      destroying: false,
      pending: null,
      idleTimer: null,
      getStderr,
    };

    const bumpIdleTimer = () => {
      if (worker.idleTimer) clearTimeout(worker.idleTimer);
      worker.idleTimer = setTimeout(() => {
        void this._destroyPredictWorker(worker, 'idle_timeout');
      }, this.idleTimeoutMs);
      worker.idleTimer.unref?.();
    };
    worker.bumpIdleTimer = bumpIdleTimer;
    bumpIdleTimer();

    attachNdjsonReader(child.stdout, (msg) => {
      if (worker.epoch !== this.predictWorkerEpoch || worker.closed) return;
      if (msg?.event === 'init' && msg?.conversation_id) {
        worker.cliConversationId = String(msg.conversation_id).trim();
        this.ledger.markActive(worker.cliConversationId, worker.pid, 'predict');
        return;
      }
      if (msg?.event === 'result') {
        const res = msg.result || {};
        if (!worker.cliConversationId && res.conversation_id) {
          worker.cliConversationId = String(res.conversation_id).trim();
          this.ledger.markActive(worker.cliConversationId, worker.pid, 'predict');
        }
        const pending = worker.pending;
        if (!pending) return;
        worker.pending = null;
        clearTimeout(pending.timer);
        worker.turnsUsed += 1;
        worker.bumpIdleTimer();

        if (res.status !== 'SUCCESS') {
          pending.reject(new Error(res.error || `Helium predict failed: ${res.status || 'UNKNOWN'}`));
          void this._destroyPredictWorker(worker, 'result_error');
          return;
        }
        pending.resolve({
          text: String(res.response || ''),
          cliConversationId: worker.cliConversationId,
          turnsUsed: worker.turnsUsed,
        });
        if (worker.turnsUsed >= this.maxTurnsPerWorker) {
          void this._destroyPredictWorker(worker, 'max_turns');
        }
      }
    });

    child.stdin?.on('error', (err) => {
      if (worker.pending) {
        const p = worker.pending;
        worker.pending = null;
        clearTimeout(p.timer);
        p.reject(err);
      }
      void this._destroyPredictWorker(worker, 'stdin_error');
    });

    child.on('error', (err) => {
      if (worker.pending) {
        const p = worker.pending;
        worker.pending = null;
        clearTimeout(p.timer);
        p.reject(err);
      }
      void this._destroyPredictWorker(worker, 'spawn_error');
    });

    child.on('exit', (code) => {
      worker.closed = true;
      if (worker.idleTimer) {
        clearTimeout(worker.idleTimer);
        worker.idleTimer = null;
      }
      if (this.predictWorker === worker) {
        this.predictWorker = null;
      }
      if (worker.pending) {
        const p = worker.pending;
        worker.pending = null;
        clearTimeout(p.timer);
        p.reject(new Error(`Predict worker exited (${code}): ${worker.getStderr()}`));
      }
      if (worker.cliConversationId) {
        this.ledger.markPendingClean(worker.cliConversationId);
        void this.drainCleanQueue();
      }
    });

    this.predictWorker = worker;
    return worker;
  }

  prewarmForConversation(boundConversationId) {
    const cid = String(boundConversationId || '').trim();
    if (!cid || this.disposed) return;
    if (this.predictWorker && !this.predictWorker.closed && this.predictWorker.boundConversationId === cid) {
      this.predictWorker.bumpIdleTimer?.();
      return;
    }
    const run = async () => {
      if (this.disposed) return;
      if (this.predictWorker && !this.predictWorker.closed && this.predictWorker.boundConversationId === cid) {
        return;
      }
      if (this.predictWorker) {
        await this._destroyPredictWorker(this.predictWorker, 'prewarm_switch');
      }
      this._startPredictWorkerFor(cid);
    };
    const next = this.predictTail.then(run, run);
    this.predictTail = next.catch(() => {});
  }

  predictForConversation(boundConversationId, promptText, { timeoutMs = PREDICT_TIMEOUT_MS } = {}) {
    const cid = String(boundConversationId || '').trim();
    const requestId = randomUUID();
    const run = async () => {
      if (this.disposed) throw new Error('HeliumInferenceManager disposed');
      if (this.predictWorker && (this.predictWorker.closed || this.predictWorker.boundConversationId !== cid)) {
        await this._destroyPredictWorker(this.predictWorker, 'conversation_switch');
      }
      const worker = this.predictWorker || this._startPredictWorkerFor(cid);
      const expectedEpoch = worker.epoch;

      return await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          if (worker.pending?.requestId === requestId) {
            worker.pending = null;
            reject(new Error('Predict request timeout'));
            void this._destroyPredictWorker(worker, 'timeout');
          }
        }, timeoutMs);
        timer.unref?.();

        worker.pending = { requestId, expectedEpoch, resolve, reject, timer };
        worker.bumpIdleTimer();

        const payload = `${JSON.stringify({ event: 'user', message: { content: String(promptText || '') } })}\n`;
        try {
          worker.child.stdin.write(payload, 'utf8');
        } catch (err) {
          if (worker.pending?.requestId === requestId) {
            worker.pending = null;
            clearTimeout(timer);
            reject(err);
          }
          void this._destroyPredictWorker(worker, 'stdin_write_error');
        }
      });
    };

    const next = this.predictTail.then(run, run);
    this.predictTail = next.catch(() => {});
    return next;
  }

  _spawnFreshOneShot(task = 'standby') {
    const args = [
      '--model',
      this.model,
      '--disable-slash-commands',
      '--input-format',
      'stream-json',
      '--output-format',
      'stream-json',
    ];
    const child = this.spawnAgyFn(args, {
      task,
      cwd: this.workerCwd,
      platform: this.platform,
    });
    const entry = {
      child,
      pid: child.pid || 0,
      cliConversationId: '',
      claimed: false,
      closed: false,
      cleanupPromise: null,
      idleTimer: null,
      getStderr: attachBoundedStderr(child.stderr),
      bufferedMessages: [],
      messageListener: null,
    };

    attachNdjsonReader(child.stdout, (msg) => {
      if (msg?.event === 'init' && msg?.conversation_id) {
        entry.cliConversationId = String(msg.conversation_id).trim();
        this.ledger.markActive(entry.cliConversationId, entry.pid, task);
      }
      if (entry.messageListener) {
        entry.messageListener(msg);
      } else {
        entry.bufferedMessages.push(msg);
      }
    });

    child.stdin?.on('error', () => {
      if (!entry.claimed) {
        void this._discardStandby(entry);
      }
    });

    child.on('error', () => {
      entry.closed = true;
      this.spawnCooldownUntilMs = Date.now() + SPAWN_ERROR_COOLDOWN_MS;
      if (!entry.claimed) {
        void this._discardStandby(entry);
      }
    });

    child.on('exit', () => {
      entry.closed = true;
      if (entry.idleTimer) {
        clearTimeout(entry.idleTimer);
        entry.idleTimer = null;
      }
      if (this.standbyOneShot === entry) {
        this.standbyOneShot = null;
      }
      if (!entry.claimed && entry.cliConversationId) {
        this.ledger.markPendingClean(entry.cliConversationId);
        void this.drainCleanQueue();
      }
    });

    return entry;
  }

  async _discardStandby(entry) {
    if (!entry || entry.claimed) return;
    const cleanupPromise = this._scheduleEntryCleanup(entry, entry.cliConversationId, { graceMs: 400 });
    if (this.standbyOneShot === entry) {
      this.standbyOneShot = null;
    }
    await cleanupPromise;
  }

  _armStandbyIdleTimer(entry) {
    if (!entry || entry.closed || entry.claimed) return;
    if (entry.idleTimer) clearTimeout(entry.idleTimer);
    entry.idleTimer = setTimeout(() => {
      void this._discardStandby(entry);
    }, Math.min(this.idleTimeoutMs, STANDBY_IDLE_TIMEOUT_MS));
    entry.idleTimer.unref?.();
  }

  prewarmOneShotStandby({ force = false } = {}) {
    if (this.disposed) return { warmed: false, reason: 'disposed' };
    const now = Date.now();
    if (now < this.spawnCooldownUntilMs) return { warmed: false, reason: 'cooldown' };
    if (this.standbyOneShot && !this.standbyOneShot.closed && !this.standbyOneShot.claimed) {
      this._armStandbyIdleTimer(this.standbyOneShot);
      return { warmed: false, reason: 'already_warm' };
    }
    if (!force && this.lastPrewarmAtMs > 0 && now - this.lastPrewarmAtMs < PREWARM_MIN_INTERVAL_MS) {
      return { warmed: false, reason: 'throttled' };
    }
    this.lastPrewarmAtMs = now;
    const entry = this._spawnFreshOneShot('standby');
    this._armStandbyIdleTimer(entry);
    this.standbyOneShot = entry;
    return { warmed: true, reason: 'spawned' };
  }

  async discardStandbyIfUnused() {
    if (this.standbyOneShot && !this.standbyOneShot.claimed) {
      await this._discardStandby(this.standbyOneShot);
    }
  }

  _takeStandbyOrSpawn(task) {
    const cur = this.standbyOneShot;
    if (cur && !cur.closed && !cur.claimed) {
      this.standbyOneShot = null;
      cur.claimed = true;
      if (cur.idleTimer) {
        clearTimeout(cur.idleTimer);
        cur.idleTimer = null;
      }
      return cur;
    }
    const fresh = this._spawnFreshOneShot(task);
    fresh.claimed = true;
    return fresh;
  }

  async runIsolatedOneShot(promptText, { task = 'polish', timeoutMs = POLISH_TIMEOUT_MS, rewarm = false } = {}) {
    if (this.disposed) throw new Error('HeliumInferenceManager disposed');
    const entry = this._takeStandbyOrSpawn(task);
    const { child, getStderr } = entry;
    let cliConversationId = entry.cliConversationId || '';

    return await new Promise((resolve, reject) => {
      let settled = false;
      let timer = null;
      let activeRecord = null;

      const finish = (ok, val) => {
        if (settled) return;
        settled = true;
        entry.messageListener = null;
        if (timer) clearTimeout(timer);
        const finalCid = cliConversationId || entry.cliConversationId;
        const cleanupPromise = this._scheduleEntryCleanup(entry, finalCid, { graceMs: 600 });
        if (activeRecord) {
          this.activeOneShots.delete(activeRecord);
        }
        if (rewarm && !this.disposed && ok) {
          const t = setTimeout(() => {
            this.rewarmTimers.delete(t);
            this.prewarmOneShotStandby({ force: true });
          }, 250);
          t.unref?.();
          this.rewarmTimers.add(t);
        }
        if (ok) resolve(val);
        else reject(val);
        return cleanupPromise;
      };

      activeRecord = {
        cancel: () => finish(false, new Error(`${task} aborted on dispose`)),
      };
      this.activeOneShots.add(activeRecord);

      timer = setTimeout(() => {
        void finish(false, new Error(`${task} request timeout`));
      }, timeoutMs);
      timer.unref?.();

      const handleMsg = (msg) => {
        if (msg?.event === 'init' && msg?.conversation_id) {
          cliConversationId = String(msg.conversation_id).trim();
          this.ledger.markActive(cliConversationId, child.pid || 0, task);
          return;
        }
        if (msg?.event === 'result') {
          const res = msg.result || {};
          if (!cliConversationId && res.conversation_id) {
            cliConversationId = String(res.conversation_id).trim();
            this.ledger.markActive(cliConversationId, child.pid || 0, task);
          }
          if (res.status !== 'SUCCESS') {
            void finish(false, new Error(res.error || `${task} failed: ${res.status || 'UNKNOWN'}`));
          } else {
            void finish(true, {
              text: String(res.response || ''),
              cliConversationId,
            });
          }
        }
      };

      entry.messageListener = handleMsg;
      for (const buffered of entry.bufferedMessages.splice(0)) {
        handleMsg(buffered);
      }

      child.stdin?.on('error', (err) => {
        void finish(false, err);
      });

      child.on('error', (err) => {
        this.spawnCooldownUntilMs = Date.now() + SPAWN_ERROR_COOLDOWN_MS;
        const wrapped =
          err && err.code === 'ENOENT'
            ? new Error('未找到 agy CLI，请先安装并登录 agy，或通过 AGY_BIN 指定路径')
            : err;
        void finish(false, wrapped);
      });

      child.on('exit', (code) => {
        if (!settled) {
          void finish(false, new Error(`${task} worker exited (${code}): ${getStderr()}`));
        }
      });

      const line = `${JSON.stringify({ event: 'user', message: { content: String(promptText || '') } })}\n`;
      try {
        child.stdin.write(line, 'utf8');
        child.stdin.end();
      } catch (err) {
        void finish(false, err);
      }
    });
  }

  predictOneShot(promptText, { timeoutMs = PREDICT_TIMEOUT_MS } = {}) {
    return this.runIsolatedOneShot(promptText, { task: 'predict', timeoutMs, rewarm: false });
  }

  polishDraft(promptText) {
    return this.runIsolatedOneShot(promptText, { task: 'polish', timeoutMs: POLISH_TIMEOUT_MS, rewarm: true });
  }

  generateHandoff(promptText) {
    return this.runIsolatedOneShot(promptText, { task: 'handoff', timeoutMs: HANDOFF_TIMEOUT_MS, rewarm: false });
  }

  sweepOrphanBrainDirs() {
    const activeIds = new Set(this.ledger.listAll().map((item) => item?.conversationId).filter(Boolean));
    if (this.predictWorker?.cliConversationId) activeIds.add(this.predictWorker.cliConversationId);
    if (this.standbyOneShot?.cliConversationId) activeIds.add(this.standbyOneShot.cliConversationId);
    return sweepOrphanComposerBrainDirs({
      cliDataDir: this.cliDataDir,
      activeConversationIds: activeIds,
    });
  }

  _scheduleCleanRetry() {
    if (this.disposed || this.cleanRetryTimer) return;
    this.cleanRetryTimer = setTimeout(() => {
      this.cleanRetryTimer = null;
      if (!this.disposed) {
        void this.drainCleanQueue();
      }
    }, CLEAN_RETRY_DELAY_MS);
    this.cleanRetryTimer.unref?.();
  }

  drainCleanQueue() {
    if (this.cleanPromise) {
      this.cleanRequestedAgain = true;
      return this.cleanPromise;
    }
    const taskPromise = (async () => {
      await Promise.resolve();
      let hadIncomplete = false;
      try {
        do {
          this.cleanRequestedAgain = false;
          const items = this.ledger.listCleanable();
          for (const item of items) {
            const ok = await this._cleanSingleConversation(item.conversationId);
            if (ok) {
              this.ledger.remove(item.conversationId);
            } else {
              hadIncomplete = true;
            }
          }
        } while (this.cleanRequestedAgain);
      } finally {
        if (this.cleanPromise === taskPromise) {
          this.cleanPromise = null;
        }
        if (hadIncomplete && !this.disposed) {
          this._scheduleCleanRetry();
        }
      }
    })();
    this.cleanPromise = taskPromise;
    return taskPromise;
  }

  _cleanSingleConversation(conversationId) {
    const cid = String(conversationId || '').trim();
    if (!cid) return Promise.resolve(true);
    return new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      let child;
      try {
        child = this.spawnAgyFn(['conversations', 'clean', '-y', cid], {
          task: 'clean',
          cwd: this.workerCwd,
          platform: this.platform,
        });
      } catch {
        done(false);
        return;
      }
      let out = '';
      child.stdout?.on('data', (c) => {
        out += String(c || '');
      });
      child.stderr?.on('data', (c) => {
        out += String(c || '');
      });
      const timer = setTimeout(() => {
        void this.terminateFn(child, { platform: this.platform, graceMs: 300 }).finally(() => done(false));
      }, 10_000);
      timer.unref?.();
      child.on('error', () => {
        clearTimeout(timer);
        done(false);
      });
      child.on('exit', (code) => {
        clearTimeout(timer);
        const skippedOrLocked = /\bskipped\b|\blocked\b|marked active|in use|busy/i.test(out);
        if (skippedOrLocked) {
          done(false);
          return;
        }
        const cliAccepted = code === 0 || /no matching|not found|0 conversation/i.test(out);
        if (!cliAccepted) {
          done(false);
          return;
        }
        if (UUID_RE.test(cid) && this.cliDataDir) {
          const convDbPath = join(this.cliDataDir, 'conversations', `${cid}.db`);
          if (existsSync(convDbPath)) {
            done(false);
            return;
          }
        }
        const artifactsRemoved = purgeCliConversationArtifacts(cid, { cliDataDir: this.cliDataDir });
        done(artifactsRemoved);
      });
    });
  }

  async dispose() {
    this.disposed = true;
    if (this.cleanRetryTimer) {
      clearTimeout(this.cleanRetryTimer);
      this.cleanRetryTimer = null;
    }
    for (const t of this.rewarmTimers) {
      clearTimeout(t);
    }
    this.rewarmTimers.clear();
    const inflight = Array.from(this.activeOneShots).map((rec) => Promise.resolve(rec.cancel()).catch(() => {}));
    await Promise.all([
      this.resetPredictWorker('dispose'),
      this.standbyOneShot ? this._discardStandby(this.standbyOneShot) : Promise.resolve(),
      ...inflight,
    ]);
    for (let guard = 0; guard < 8 && this.backgroundCleanups.size > 0; guard++) {
      await Promise.allSettled(Array.from(this.backgroundCleanups));
    }
    await this.drainCleanQueue();
  }
}
