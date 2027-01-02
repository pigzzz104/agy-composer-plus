import { randomUUID } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startBridgeServer, HandoffRegistry } from './bridge-server.mjs';
import { evaluateOnTarget } from './cdp-client.mjs';
import { discoverAntigravityTargets } from './cdp-targets.mjs';
import { loadConfig, updateConfigTransactional } from './config-store.mjs';
import { HeliumInferenceManager } from './helium-worker.mjs';
import { BUNDLE_VERSION, buildDisposeExpression, buildInjectionExpression } from './page-bundle.mjs';
import { resolveLeaseFilePath, resolveLeaseLockPath, resolveTakeoverLockPath, RUNTIME_DIR } from './paths.mjs';
import { atomicWriteFileSync, ensureDirSync, isPidAlive, withFileLockSync } from './platform-helpers.mjs';
import { buildPredictPrompt, sanitizePredictionOutput } from './prompt-templates.mjs';
import { StateTracker } from './state-tracker.mjs';
import { buildPredictContextSlice, readRecentTranscriptTurns } from './transcript-parser.mjs';

export const STANDBY_EXIT_CODE = 75;
const LEASE_TTL_MS = 25_000;
const LEASE_RENEW_INTERVAL_MS = 8_000;
const SYNC_FAST_INTERVAL_MS = 3_500;
const SYNC_STABLE_INTERVAL_MS = 10_000;
const HEARTBEAT_FRESH_SKIP_PROBE_MS = 15_000;
const CLEAN_DRAIN_INTERVAL_MS = 60_000;

function readJsonSafe(filePath) {
  try {
    if (!existsSync(filePath)) return null;
    const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function requestBridgeYield(port, token, timeoutMs = 1200) {
  return new Promise((resolveDone) => {
    if (!port || !token) {
      resolveDone(false);
      return;
    }
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      resolveDone(ok);
    };
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/internal/yield',
        method: 'POST',
        headers: {
          'X-Agy-Cp-Token': token,
          'Content-Length': 0,
        },
        timeout: timeoutMs,
      },
      (res) => {
        res.resume();
        finish(res.statusCode === 200);
      }
    );
    req.on('timeout', () => {
      req.destroy();
      finish(false);
    });
    req.on('error', () => finish(false));
    req.end();
  });
}

function acquireSingletonLease(leasePath, instanceId, supervised) {
  ensureDirSync(RUNTIME_DIR);
  const lockPath = resolveLeaseLockPath(leasePath);
  const takeoverPath = resolveTakeoverLockPath(leasePath);

  return withFileLockSync(takeoverPath, () => {
    const existingLock = readJsonSafe(lockPath);
    const existingLease = readJsonSafe(leasePath);
    const now = Date.now();

    if (existingLock && isPidAlive(existingLock.pid)) {
      const leaseFresh = existingLease && now - Number(existingLease.updatedAtMs || 0) < LEASE_TTL_MS;
      if (leaseFresh && existingLease.instanceId === existingLock.instanceId) {
        if (supervised && existingLease.supervised === false) {
          return { acquired: false, yieldTarget: existingLease };
        }
        return { acquired: false, yieldTarget: null };
      }
    }

    try {
      if (existsSync(lockPath)) unlinkSync(lockPath);
    } catch {
      // 忽略旧锁清理失败
    }

    let fd = -1;
    try {
      fd = openSync(lockPath, 'wx', 0o600);
      const record = {
        pid: process.pid,
        instanceId,
        supervised,
        createdAtMs: now,
        updatedAtMs: now,
      };
      writeFileSync(fd, JSON.stringify(record), 'utf8');
      atomicWriteFileSync(leasePath, JSON.stringify(record), 'utf8');
      return { acquired: true, yieldTarget: null };
    } catch {
      return { acquired: false, yieldTarget: null };
    } finally {
      if (fd >= 0) {
        try {
          closeSync(fd);
        } catch {
          // 忽略关闭异常
        }
      }
    }
  });
}

function verifyAndRenewLease(leasePath, instanceId, payload) {
  const lockPath = resolveLeaseLockPath(leasePath);
  const takeoverPath = resolveTakeoverLockPath(leasePath);
  try {
    return withFileLockSync(takeoverPath, () => {
      const curLock = readJsonSafe(lockPath);
      const curLease = readJsonSafe(leasePath);
      if (!curLock || curLock.instanceId !== instanceId || !curLease || curLease.instanceId !== instanceId) {
        return false;
      }
      const next = {
        ...payload,
        pid: process.pid,
        instanceId,
        updatedAtMs: Date.now(),
      };
      atomicWriteFileSync(lockPath, JSON.stringify({ pid: process.pid, instanceId, supervised: payload.supervised, updatedAtMs: next.updatedAtMs }), 'utf8');
      atomicWriteFileSync(leasePath, JSON.stringify(next), 'utf8');
      return true;
    });
  } catch {
    return false;
  }
}

function releaseOwnLease(leasePath, instanceId) {
  const lockPath = resolveLeaseLockPath(leasePath);
  const takeoverPath = resolveTakeoverLockPath(leasePath);
  try {
    withFileLockSync(takeoverPath, () => {
      const curLock = readJsonSafe(lockPath);
      if (curLock?.instanceId === instanceId) {
        try {
          unlinkSync(lockPath);
        } catch {
          // 忽略
        }
      }
      const curLease = readJsonSafe(leasePath);
      if (curLease?.instanceId === instanceId) {
        try {
          unlinkSync(leasePath);
        } catch {
          // 忽略
        }
      }
    });
  } catch {
    // 忽略释放异常
  }
}

export async function startDaemon() {
  const supervised = process.env.AGY_CP_SUPERVISED === '1';
  const leasePath = resolveLeaseFilePath();
  const instanceId = randomUUID();

  let attempt = acquireSingletonLease(leasePath, instanceId, supervised);
  if (!attempt.acquired && attempt.yieldTarget) {
    await requestBridgeYield(attempt.yieldTarget.port, attempt.yieldTarget.token);
    await new Promise((r) => setTimeout(r, 350));
    attempt = acquireSingletonLease(leasePath, instanceId, supervised);
  }
  if (!attempt.acquired) {
    process.exit(STANDBY_EXIT_CODE);
    return;
  }

  let config = loadConfig();
  const stateTracker = new StateTracker();
  const handoffRegistry = new HandoffRegistry();
  const helium = new HeliumInferenceManager({
    maxTurnsPerWorker: config.maxTurnsPerWorker,
    idleTimeoutMs: config.idleTimeoutMin * 60 * 1000,
  });

  const allowedOrigins = new Set();
  const injectedTargets = new Map();
  const lastHeartbeatByTarget = new Map();
  const inFlightPredictTurns = new Map();
  let shuttingDown = false;
  let bridge = null;

  const triggerPredict = (conversationId, turnEpoch) => {
    const cid = String(conversationId || '').trim();
    if (!cid || shuttingDown) return;
    if (inFlightPredictTurns.get(cid) === turnEpoch) return;
    inFlightPredictTurns.set(cid, turnEpoch);

    void (async () => {
      try {
        const transcriptPath = stateTracker.getTranscriptPathFor(cid);
        if (!transcriptPath) return;
        let turns = [];
        for (let attempt = 0; attempt < 3; attempt++) {
          const snap = await readRecentTranscriptTurns(transcriptPath, { maxTailBytes: 256 * 1024, minCompletedTurns: 2 });
          if (!snap.ok) return;
          turns = snap.turns;
          const lastTurn = turns[turns.length - 1];
          const waitingFlush =
            lastTurn &&
            lastTurn.user &&
            !/^\/[a-z0-9_-]+(?:\s.*)?$/i.test(lastTurn.user.trim()) &&
            !String(lastTurn.finalAssistant || lastTurn.assistant || '').trim();
          if (!waitingFlush || attempt === 2) break;
          await new Promise((r) => setTimeout(r, 350));
        }
        const slice = buildPredictContextSlice(turns, { maxChars: 2400 });
        if (!slice) return;
        const res = await helium.predictOneShot(buildPredictPrompt(slice));
        const cleaned = sanitizePredictionOutput(res.text);
        if (cleaned) {
          stateTracker.setPrediction(cid, { turnEpoch, text: cleaned });
        }
      } catch {
        // 预测失败静默跳过，不干扰主对话
      } finally {
        if (inFlightPredictTurns.get(cid) === turnEpoch) {
          inFlightPredictTurns.delete(cid);
        }
      }
    })();
  };

  let shutdownFn = async () => {};

  bridge = await startBridgeServer({
    instanceId,
    getConfig: () => config,
    patchConfig: (patch) => {
      config = updateConfigTransactional(patch);
      helium.updateOptions({
        maxTurnsPerWorker: config.maxTurnsPerWorker,
        idleTimeoutMs: config.idleTimeoutMin * 60 * 1000,
      });
      if (!config.features.ghostPredict && !config.features.draftPolish && !config.features.exportHandoff) {
        void helium.discardStandbyIfUnused();
      }
      return config;
    },
    stateTracker,
    helium,
    handoffRegistry,
    getAllowedOrigins: () => allowedOrigins,
    onYieldRequested: () => {
      void shutdownFn({ disposePages: false, exitCode: 0 });
    },
    onTriggerPredict: triggerPredict,
    onPrewarmPredict: () => {
      if (!shuttingDown && config.features.ghostPredict) {
        helium.prewarmOneShotStandby();
      }
    },
    onTargetHeartbeat: (tid) => {
      if (tid) lastHeartbeatByTarget.set(tid, Date.now());
    },
  });

  const baseLeasePayload = () => ({
    supervised,
    port: bridge.port,
    token: bridge.token,
    bundleVersion: BUNDLE_VERSION,
  });

  if (!verifyAndRenewLease(leasePath, instanceId, baseLeasePayload())) {
    await bridge.close();
    await helium.dispose();
    process.exit(STANDBY_EXIT_CODE);
    return;
  }

  let syncing = false;
  let syncTimer = null;
  let nextSyncDelayMs = SYNC_FAST_INTERVAL_MS;

  function scheduleNextSync(delayMs = nextSyncDelayMs) {
    if (shuttingDown) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      syncTimer = null;
      void syncTargets();
    }, delayMs);
    syncTimer.unref?.();
  }

  async function syncTargets() {
    if (shuttingDown || syncing) return;
    syncing = true;
    let hadChangeOrIssue = false;
    try {
      const discovered = await discoverAntigravityTargets();
      const liveIds = new Set();
      const now = Date.now();
      const tasks = [];

      for (const target of discovered.targets) {
        liveIds.add(target.targetId);
        if (target.origin) allowedOrigins.add(target.origin);

        const prev = injectedTargets.get(target.targetId);
        const needInject = !prev || prev.wsUrl !== target.wsUrl;
        const lastHb = lastHeartbeatByTarget.get(target.targetId) || 0;
        const heartbeatFresh = !needInject && lastHb > 0 && now - lastHb < HEARTBEAT_FRESH_SKIP_PROBE_MS;

        if (heartbeatFresh) {
          continue;
        }

        tasks.push(
          (async () => {
            if (needInject) {
              hadChangeOrIssue = true;
              const expr = buildInjectionExpression({
                bridgePort: bridge.port,
                bridgeToken: bridge.token,
                daemonInstanceId: instanceId,
                targetId: target.targetId,
                config,
              });
              try {
                await evaluateOnTarget(target.wsUrl, expr, 4500);
                injectedTargets.set(target.targetId, { wsUrl: target.wsUrl, injectedAtMs: Date.now() });
              } catch {
                // 等待下一轮巡检重试
              }
              return;
            }
            try {
              const probe = await evaluateOnTarget(
                target.wsUrl,
                `Boolean(window.__AGY_CP__ && window.__AGY_CP__.version === ${JSON.stringify(BUNDLE_VERSION)} && window.__AGY_CP__.daemonInstanceId === ${JSON.stringify(instanceId)})`,
                2000
              );
              if (probe?.result?.result?.value !== true) {
                hadChangeOrIssue = true;
                const expr = buildInjectionExpression({
                  bridgePort: bridge.port,
                  bridgeToken: bridge.token,
                  daemonInstanceId: instanceId,
                  targetId: target.targetId,
                  config,
                });
                await evaluateOnTarget(target.wsUrl, expr, 4500);
                injectedTargets.set(target.targetId, { wsUrl: target.wsUrl, injectedAtMs: Date.now() });
              }
            } catch {
              hadChangeOrIssue = true;
              injectedTargets.delete(target.targetId);
            }
          })()
        );
      }

      if (tasks.length > 0) {
        await Promise.all(tasks);
      }

      for (const tid of Array.from(injectedTargets.keys())) {
        if (!liveIds.has(tid)) {
          hadChangeOrIssue = true;
          injectedTargets.delete(tid);
          lastHeartbeatByTarget.delete(tid);
          stateTracker.unbindTarget(tid);
        }
      }

      const allHealthy = discovered.targets.length > 0 && !hadChangeOrIssue;
      nextSyncDelayMs = allHealthy ? SYNC_STABLE_INTERVAL_MS : SYNC_FAST_INTERVAL_MS;
    } finally {
      syncing = false;
      scheduleNextSync(nextSyncDelayMs);
    }
  }

  const leaseTimer = setInterval(() => {
    if (shuttingDown) return;
    const stillOwner = verifyAndRenewLease(leasePath, instanceId, baseLeasePayload());
    if (!stillOwner) {
      void shutdownFn({ disposePages: false, exitCode: STANDBY_EXIT_CODE });
    }
  }, LEASE_RENEW_INTERVAL_MS);
  leaseTimer.unref?.();

  const cleanTimer = setInterval(() => {
    stateTracker.sweepStaleSessions();
    void helium.drainCleanQueue();
  }, CLEAN_DRAIN_INTERVAL_MS);
  cleanTimer.unref?.();

  shutdownFn = async ({ disposePages = true, exitCode = 0 } = {}) => {
    if (shuttingDown) return;
    shuttingDown = true;
    clearInterval(leaseTimer);
    if (syncTimer) clearTimeout(syncTimer);
    clearInterval(cleanTimer);

    const disposeExpr = disposePages ? buildDisposeExpression(instanceId) : '';
    const pageCleanup = disposePages
      ? Promise.all(
          Array.from(injectedTargets.values()).map((entry) =>
            evaluateOnTarget(entry.wsUrl, disposeExpr, 1200).catch(() => {})
          )
        )
      : Promise.resolve();

    await Promise.all([pageCleanup, helium.dispose().catch(() => {})]);
    await bridge.close().catch(() => {});
    releaseOwnLease(leasePath, instanceId);
    process.exit(exitCode);
  };

  process.on('SIGTERM', () => void shutdownFn({ disposePages: true, exitCode: 0 }));
  process.on('SIGINT', () => void shutdownFn({ disposePages: true, exitCode: 0 }));

  if (supervised) {
    let stdinBuf = '';
    process.stdin.on('data', (chunk) => {
      stdinBuf += String(chunk || '');
      if (stdinBuf.includes('SHUTDOWN_DISPOSE')) {
        void shutdownFn({ disposePages: true, exitCode: 0 });
      } else if (stdinBuf.includes('SHUTDOWN_KEEP')) {
        void shutdownFn({ disposePages: false, exitCode: 0 });
      }
    });
    process.stdin.on('end', () => void shutdownFn({ disposePages: true, exitCode: 0 }));
    process.stdin.resume();
  }

  void helium.drainCleanQueue().then(() => {
    try {
      helium.sweepOrphanBrainDirs();
    } catch {
      // 忽略启动期孤儿目录巡检异常
    }
  });
  await syncTargets();
}

const isEntry =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isEntry) {
  void startDaemon();
}
