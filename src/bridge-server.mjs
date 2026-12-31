import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { unlink as fsUnlink, writeFile as fsWriteFile } from 'node:fs/promises';
import http from 'node:http';
import { join } from 'node:path';
import { EXPORTS_DIR, HANDOFFS_DIR } from './paths.mjs';
import { atomicWriteFileSync, ensureDirSync, pickSaveMarkdownPath, renameFileWithRetrySync } from './platform-helpers.mjs';
import {
  buildContextSlice,
  buildConversationTurns,
  buildHandoffInputSlice,
  formatCleanMarkdown,
  formatHandoffMessage,
  readRecentTranscriptTurns,
  readTranscriptRecords,
} from './transcript-parser.mjs';
import {
  buildHandoffSummaryPrompt,
  buildPolishPrompt,
  buildPredictPrompt,
  sanitizeHandoffOutput,
  sanitizePolishOutput,
  sanitizePredictionOutput,
} from './prompt-templates.mjs';

const MAX_JSON_BODY = 256 * 1024;
const HANDOFF_AUTOFILL_TTL_MS = 10_000;
const VSCODE_ORIGIN_RE = /^vscode-(?:file|webview):\/\/.+$/i;
const LOOPBACK_ORIGIN_RE = /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/i;

function verifyToken(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string' || !expected) return false;
  const a = Buffer.from(actual, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, maxBytes = MAX_JSON_BODY) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (total === 0) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function formatTimestampCompact(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('');
}

export class HandoffRegistry {
  constructor({ nowFn = () => Date.now(), autoFillTtlMs = HANDOFF_AUTOFILL_TTL_MS } = {}) {
    this.nowFn = nowFn;
    this.autoFillTtlMs = autoFillTtlMs;
    this.transactions = new Map();
    this.lastManualByScope = new Map();
  }

  _scopeKey(targetId, project) {
    return `${String(targetId || '').trim()}|${String(project || '').trim()}`;
  }

  _pruneExpired(now = this.nowFn()) {
    for (const [id, tx] of this.transactions.entries()) {
      if (tx.status === 'pending' && tx.autoFillUntilMs > 0 && now > tx.autoFillUntilMs) {
        tx.status = 'expired';
      }
      if (now - tx.createdAtMs > 5 * 60_000) {
        this.transactions.delete(id);
      }
    }
  }

  create({ sourceConversationId, sourceTargetId, targetProject, text, archivePath, transcriptPath }) {
    const now = this.nowFn();
    this._pruneExpired(now);
    const tx = {
      handoffId: randomUUID(),
      sourceConversationId: String(sourceConversationId || '').trim(),
      sourceTargetId: String(sourceTargetId || '').trim(),
      targetProject: String(targetProject || '').trim(),
      text: String(text || ''),
      archivePath: String(archivePath || ''),
      transcriptPath: String(transcriptPath || ''),
      createdAtMs: now,
      autoFillUntilMs: 0,
      status: 'staged',
      claimedByTargetId: '',
    };
    this.transactions.set(tx.handoffId, tx);
    const manualRecord = {
      handoffId: tx.handoffId,
      text: tx.text,
      archivePath: tx.archivePath,
      transcriptPath: tx.transcriptPath,
      targetProject: tx.targetProject,
      createdAtMs: now,
    };
    this.lastManualByScope.set(this._scopeKey(tx.sourceTargetId, tx.targetProject), manualRecord);
    return tx;
  }

  activate({ handoffId, targetId }) {
    const tx = this.transactions.get(String(handoffId || ''));
    if (!tx || tx.status !== 'staged') return { ok: false, reason: 'not_staged' };
    if (tx.sourceTargetId && targetId && tx.sourceTargetId !== targetId) {
      return { ok: false, reason: 'target_mismatch' };
    }
    const now = this.nowFn();
    tx.status = 'pending';
    tx.autoFillUntilMs = now + this.autoFillTtlMs;
    return { ok: true, handoffId: tx.handoffId, autoFillUntilMs: tx.autoFillUntilMs };
  }

  peekForTarget({ targetId, conversationId, project }) {
    const now = this.nowFn();
    this._pruneExpired(now);
    const tid = String(targetId || '').trim();
    const cid = String(conversationId || '').trim();
    const proj = String(project || '').trim();

    let matched = null;
    for (const tx of this.transactions.values()) {
      if (tx.status !== 'pending') continue;
      if (tx.autoFillUntilMs <= 0 || now > tx.autoFillUntilMs) {
        tx.status = 'expired';
        continue;
      }
      if (tx.sourceTargetId && tid !== tx.sourceTargetId) continue;
      if (tx.sourceConversationId && cid && tx.sourceConversationId === cid) continue;
      if (tx.targetProject && proj !== tx.targetProject) continue;
      if (!matched || tx.createdAtMs > matched.createdAtMs) {
        matched = tx;
      }
    }
    if (!matched) return null;
    return {
      handoffId: matched.handoffId,
      autoFillUntilMs: matched.autoFillUntilMs,
      sourceConversationId: matched.sourceConversationId,
      targetProject: matched.targetProject,
    };
  }

  claim({ handoffId, targetId, conversationId, project }) {
    const tx = this.transactions.get(String(handoffId || ''));
    if (!tx) {
      return { ok: false, reason: 'not_found' };
    }
    const now = this.nowFn();
    if (tx.autoFillUntilMs <= 0 || now > tx.autoFillUntilMs) {
      if (tx.status === 'pending') tx.status = 'expired';
      return { ok: false, reason: 'expired' };
    }
    if (tx.status !== 'pending') {
      return { ok: false, reason: `invalid_status:${tx.status}` };
    }
    if (tx.sourceTargetId && targetId !== tx.sourceTargetId) {
      return { ok: false, reason: 'target_mismatch' };
    }
    if (tx.sourceConversationId && conversationId && conversationId === tx.sourceConversationId) {
      return { ok: false, reason: 'same_conversation' };
    }
    const proj = String(project || '').trim();
    if (tx.targetProject && proj !== tx.targetProject) {
      return { ok: false, reason: 'project_mismatch' };
    }
    tx.status = 'claimed';
    tx.claimedByTargetId = String(targetId || '');
    return { ok: true, handoffId: tx.handoffId, text: tx.text };
  }

  consume({ handoffId, targetId, ok }) {
    const tx = this.transactions.get(String(handoffId || ''));
    if (!tx) return false;
    if (tx.status !== 'claimed' || (tx.claimedByTargetId && targetId && tx.claimedByTargetId !== targetId)) {
      return false;
    }
    tx.status = ok ? 'consumed' : 'failed';
    return true;
  }

  getLastManual({ targetId = '', project = '' } = {}) {
    return this.lastManualByScope.get(this._scopeKey(targetId, project)) || null;
  }
}

export async function startBridgeServer({
  instanceId,
  getConfig,
  patchConfig,
  stateTracker,
  helium,
  handoffRegistry = new HandoffRegistry(),
  getAllowedOrigins = () => new Set(),
  onYieldRequested = null,
  onTriggerPredict = null,
  onPrewarmPredict = null,
  onTargetHeartbeat = null,
  exportsDir = EXPORTS_DIR,
  handoffsDir = HANDOFFS_DIR,
  pickSavePathFn = pickSaveMarkdownPath,
  platform = process.platform,
  token = randomBytes(32).toString('hex'),
} = {}) {
  const isOriginAllowed = (origin) => {
    if (!origin) return false;
    const dynamic = getAllowedOrigins();
    if (dynamic && dynamic.size > 0) {
      if (dynamic.has(origin)) return true;
      return VSCODE_ORIGIN_RE.test(origin);
    }
    return LOOPBACK_ORIGIN_RE.test(origin) || VSCODE_ORIGIN_RE.test(origin);
  };

  const applyCorsHeaders = (res, origin) => {
    if (origin && isOriginAllowed(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Agy-Cp-Token');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
    res.setHeader('Cache-Control', 'no-store');
  };

  async function buildTranscriptExportData(conversationId, title = '') {
    const transcriptPath = stateTracker.getTranscriptPathFor(conversationId);
    if (!transcriptPath) {
      throw Object.assign(new Error('未找到当前会话的 transcript.jsonl 文件'), { statusCode: 404 });
    }
    const snap = await readTranscriptRecords(transcriptPath);
    if (!snap.ok) {
      throw Object.assign(new Error('读取会话日志失败'), { statusCode: 404 });
    }
    const turns = buildConversationTurns(snap.records);
    const markdown = formatCleanMarkdown({
      conversationId,
      title,
      transcriptPath,
      turns,
      skippedLines: snap.skippedLines,
    });
    return { transcriptPath, turns, skippedLines: snap.skippedLines, markdown };
  }

  const server = http.createServer(async (req, res) => {
    const origin = String(req.headers.origin || '').trim();
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = url.pathname;
    const method = String(req.method || 'GET').toUpperCase();

    if (method === 'OPTIONS') {
      if (origin && !isOriginAllowed(origin)) {
        sendJson(res, 403, { ok: false, error: 'Origin not allowed' });
        return;
      }
      applyCorsHeaders(res, origin);
      res.writeHead(204);
      res.end();
      return;
    }

    if (origin) {
      if (!isOriginAllowed(origin)) {
        sendJson(res, 403, { ok: false, error: 'Origin not allowed' });
        return;
      }
      applyCorsHeaders(res, origin);
    } else {
      res.setHeader('Cache-Control', 'no-store');
    }

    if (pathname === '/health' && method === 'GET') {
      sendJson(res, 200, { ok: true, instanceId, pid: process.pid });
      return;
    }

    const reqToken = String(req.headers['x-agy-cp-token'] || '');
    if (!verifyToken(reqToken, token)) {
      sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      return;
    }

    if (pathname.startsWith('/internal/') && origin) {
      sendJson(res, 403, { ok: false, error: 'Internal endpoints forbid browser origins' });
      return;
    }

    try {
      if (pathname === '/internal/hook' && method === 'POST') {
        const body = await readJsonBody(req);
        const result = stateTracker.recordHookEvent(body);
        const cfg = getConfig();
        if (result.shouldPrewarm && cfg.features.ghostPredict && typeof onPrewarmPredict === 'function') {
          onPrewarmPredict(String(body.conversationId || ''));
        }
        if (result.shouldPredict && cfg.features.ghostPredict && typeof onTriggerPredict === 'function') {
          onTriggerPredict(String(body.conversationId || ''), result.turnEpoch);
        }
        sendJson(res, 200, { ok: true, ...result });
        return;
      }

      if (pathname === '/internal/status' && method === 'GET') {
        sendJson(res, 200, {
          ok: true,
          instanceId,
          pid: process.pid,
          config: getConfig(),
          worker: helium.getStatus(),
        });
        return;
      }

      if (pathname === '/internal/config' && method === 'POST') {
        const body = await readJsonBody(req);
        const next = patchConfig(body);
        sendJson(res, 200, { ok: true, config: next });
        return;
      }

      if (pathname === '/internal/worker/reset' && method === 'POST') {
        await helium.resetPredictWorker('cli_reset');
        await helium.drainCleanQueue();
        sendJson(res, 200, { ok: true, worker: helium.getStatus() });
        return;
      }

      if (pathname === '/internal/yield' && method === 'POST') {
        sendJson(res, 200, { ok: true });
        if (typeof onYieldRequested === 'function') {
          setTimeout(() => onYieldRequested(), 20);
        }
        return;
      }

      if (pathname === '/api/heartbeat' && method === 'POST') {
        const body = await readJsonBody(req);
        const cfg = getConfig();
        const tid = String(body.targetId || '').trim();
        if (tid && typeof onTargetHeartbeat === 'function') {
          onTargetHeartbeat(tid);
        }
        const hbRes = stateTracker.recordFrontendHeartbeat(body, { staleWarnSec: cfg.staleWarnSec });
        const cid = String(body.conversationId || '').trim();
        if (hbRes?.shouldPredict && cfg.features.ghostPredict && typeof onTriggerPredict === 'function') {
          onTriggerPredict(cid, hbRes.turnEpoch);
        }
        const state = hbRes?.snapshot || stateTracker.getSnapshot(cid, { staleWarnSec: cfg.staleWarnSec });
        const proj = String(body.project || '').trim();
        const pendingHandoff = handoffRegistry.peekForTarget({
          targetId: tid,
          conversationId: cid,
          project: proj,
        });
        sendJson(res, 200, {
          ok: true,
          instanceId,
          config: cfg,
          state,
          worker: helium.getStatus(),
          pendingHandoff,
          hasLastHandoff: Boolean(handoffRegistry.getLastManual({ targetId: tid, project: proj })),
        });
        return;
      }

      if (pathname === '/api/config' && method === 'POST') {
        const body = await readJsonBody(req);
        const next = patchConfig(body);
        sendJson(res, 200, { ok: true, config: next });
        return;
      }

      if (pathname === '/api/worker/reset' && method === 'POST') {
        await helium.resetPredictWorker('ui_reset');
        await helium.drainCleanQueue();
        sendJson(res, 200, { ok: true, worker: helium.getStatus() });
        return;
      }

      if (pathname === '/api/predict' && method === 'POST') {
        const body = await readJsonBody(req);
        const cfg = getConfig();
        if (!cfg.features.ghostPredict) {
          sendJson(res, 200, { ok: true, prediction: null });
          return;
        }
        const cid = String(body.conversationId || '').trim();
        const snap = stateTracker.getSnapshot(cid, { staleWarnSec: cfg.staleWarnSec });
        if (!cid || snap.phase === 'running') {
          sendJson(res, 200, { ok: true, prediction: null });
          return;
        }
        const transcriptPath = stateTracker.getTranscriptPathFor(cid);
        if (!transcriptPath) {
          sendJson(res, 200, { ok: true, prediction: null });
          return;
        }
        const rec = await readTranscriptRecords(transcriptPath);
        const turns = buildConversationTurns(rec.records);
        const slice = buildContextSlice(turns, { maxTurns: 3, maxChars: 3500 });
        if (!slice) {
          sendJson(res, 200, { ok: true, prediction: null });
          return;
        }
        const raw = await helium.predictForConversation(cid, buildPredictPrompt(slice));
        const cleaned = sanitizePredictionOutput(raw.text);
        stateTracker.setPrediction(cid, { turnEpoch: snap.turnEpoch, text: cleaned });
        sendJson(res, 200, { ok: true, prediction: cleaned ? { text: cleaned, turnEpoch: snap.turnEpoch } : null });
        return;
      }

      if (pathname === '/api/prewarm' && method === 'POST') {
        const body = await readJsonBody(req);
        const cfg = getConfig();
        const reason = String(body.reason || 'any').trim().toLowerCase();
        const allowed =
          (reason === 'draft' && cfg.features.draftPolish) ||
          (reason === 'menu' && cfg.features.exportHandoff) ||
          (reason !== 'draft' && reason !== 'menu' && (cfg.features.draftPolish || cfg.features.exportHandoff || cfg.features.ghostPredict));
        if (!allowed || typeof helium.prewarmOneShotStandby !== 'function') {
          sendJson(res, 200, { ok: true, warmed: false, reason: 'disabled' });
          return;
        }
        const prewarmRes = helium.prewarmOneShotStandby() || { warmed: true, reason: 'spawned' };
        sendJson(res, 200, { ok: true, ...prewarmRes });
        return;
      }

      if (pathname === '/api/polish' && method === 'POST') {
        const body = await readJsonBody(req);
        const cfg = getConfig();
        if (!cfg.features.draftPolish) {
          sendJson(res, 400, { ok: false, error: '草稿润色功能已关闭' });
          return;
        }
        const draft = String(body.draft || '').trim();
        if (!draft) {
          sendJson(res, 400, { ok: false, error: '输入框为空，无可润色草稿' });
          return;
        }
        const cid = String(body.conversationId || '').trim();
        let recentContext = '';
        if (cid) {
          const tp = stateTracker.getTranscriptPathFor(cid);
          if (tp) {
            const recent = await readRecentTranscriptTurns(tp, { maxTailBytes: 64 * 1024, minCompletedTurns: 1 });
            if (recent.ok) {
              recentContext = buildContextSlice(recent.turns, { maxTurns: 1, maxChars: 420 });
            }
          }
        }
        const raw = await helium.polishDraft(buildPolishPrompt(draft, recentContext));
        const polished = sanitizePolishOutput(raw.text);
        if (!polished) {
          sendJson(res, 502, { ok: false, error: '模型未返回有效润色结果' });
          return;
        }
        sendJson(res, 200, { ok: true, polished });
        return;
      }

      if (pathname === '/api/export/markdown' && method === 'POST') {
        const body = await readJsonBody(req);
        const cid = String(body.conversationId || '').trim();
        const title = String(body.title || '').trim();
        const mode = String(body.mode || 'copy').trim();
        if (!cid) {
          sendJson(res, 400, { ok: false, error: '当前页面未绑定会话 ID' });
          return;
        }
        if (mode === 'copy') {
          const data = await buildTranscriptExportData(cid, title);
          sendJson(res, 200, {
            ok: true,
            status: 'ready',
            markdown: data.markdown,
            turnsCount: data.turns.length,
            skippedLines: data.skippedLines,
            transcriptPath: data.transcriptPath,
          });
          return;
        }

        const defaultFileName = `antigravity-${cid.slice(0, 8)}-${formatTimestampCompact()}.md`;
        if (mode === 'save_default') {
          const data = await buildTranscriptExportData(cid, title);
          ensureDirSync(exportsDir);
          const outPath = join(exportsDir, defaultFileName);
          atomicWriteFileSync(outPath, data.markdown, 'utf8', { platform });
          sendJson(res, 200, {
            ok: true,
            status: 'saved',
            path: outPath,
            turnsCount: data.turns.length,
            skippedLines: data.skippedLines,
          });
          return;
        }

        ensureDirSync(exportsDir);
        const dataPromise = buildTranscriptExportData(cid, title);
        dataPromise.catch(() => {});
        const picked = await pickSavePathFn({
          defaultName: defaultFileName,
          initialDir: exportsDir,
          platform,
        });
        if (picked.status === 'cancelled') {
          sendJson(res, 200, { ok: true, status: 'cancelled' });
          return;
        }
        if (picked.status === 'unavailable') {
          await dataPromise;
          sendJson(res, 200, {
            ok: true,
            status: 'unavailable',
            defaultDir: exportsDir,
            defaultFileName,
          });
          return;
        }
        if (picked.status !== 'picked' || !picked.path) {
          sendJson(res, 500, { ok: false, error: picked.error || '打开保存对话框失败' });
          return;
        }
        const data = await dataPromise;
        atomicWriteFileSync(picked.path, data.markdown, 'utf8', { platform });
        sendJson(res, 200, {
          ok: true,
          status: 'saved',
          path: picked.path,
          turnsCount: data.turns.length,
          skippedLines: data.skippedLines,
        });
        return;
      }

      if (pathname === '/api/handoff/create' && method === 'POST') {
        const body = await readJsonBody(req);
        const cid = String(body.conversationId || '').trim();
        const title = String(body.title || '').trim();
        const targetId = String(body.targetId || '').trim();
        const project = String(body.project || '').trim();
        if (!cid) {
          sendJson(res, 400, { ok: false, error: '当前页面未绑定会话 ID' });
          return;
        }
        const data = await buildTranscriptExportData(cid, title);
        const slice = buildHandoffInputSlice(data.turns, { maxChars: 11_000 });
        if (!slice) {
          sendJson(res, 400, { ok: false, error: '当前会话无有效对话内容可交接' });
          return;
        }
        ensureDirSync(handoffsDir);
        const archivePath = join(handoffsDir, `handoff-${cid.slice(0, 8)}-${formatTimestampCompact()}.md`);
        const tmpArchivePath = `${archivePath}.${process.pid}.${Date.now()}.tmp`;

        const llmPromise = helium.generateHandoff(buildHandoffSummaryPrompt(slice));
        const archivePromise = fsWriteFile(tmpArchivePath, data.markdown, 'utf8').then(() => {
          renameFileWithRetrySync(tmpArchivePath, archivePath, { platform });
        });

        let raw;
        try {
          [, raw] = await Promise.all([archivePromise, llmPromise]);
        } catch (err) {
          await archivePromise.catch(() => {});
          await fsUnlink(tmpArchivePath).catch(() => {});
          await fsUnlink(archivePath).catch(() => {});
          throw err;
        }
        const summary = sanitizeHandoffOutput(raw.text);
        if (!summary) {
          await fsUnlink(archivePath).catch(() => {});
          sendJson(res, 502, { ok: false, error: '交接摘要生成失败' });
          return;
        }
        const text = formatHandoffMessage({
          summary,
          transcriptPath: data.transcriptPath,
          handoffArchivePath: archivePath,
          skippedLines: data.skippedLines,
        });
        const tx = handoffRegistry.create({
          sourceConversationId: cid,
          sourceTargetId: targetId,
          targetProject: project,
          text,
          archivePath,
          transcriptPath: data.transcriptPath,
        });
        sendJson(res, 200, {
          ok: true,
          handoffId: tx.handoffId,
          text: tx.text,
          archivePath,
          transcriptPath: data.transcriptPath,
          skippedLines: data.skippedLines,
          autoFillUntilMs: tx.autoFillUntilMs,
        });
        return;
      }

      if (pathname === '/api/handoff/activate' && method === 'POST') {
        const body = await readJsonBody(req);
        const resAct = handoffRegistry.activate({
          handoffId: String(body.handoffId || ''),
          targetId: String(body.targetId || ''),
        });
        sendJson(res, 200, resAct);
        return;
      }

      if (pathname === '/api/handoff/claim' && method === 'POST') {
        const body = await readJsonBody(req);
        const claimed = handoffRegistry.claim({
          handoffId: String(body.handoffId || ''),
          targetId: String(body.targetId || ''),
          conversationId: String(body.conversationId || ''),
          project: String(body.project || ''),
        });
        sendJson(res, 200, claimed);
        return;
      }

      if (pathname === '/api/handoff/consume' && method === 'POST') {
        const body = await readJsonBody(req);
        const ok = handoffRegistry.consume({
          handoffId: String(body.handoffId || ''),
          targetId: String(body.targetId || ''),
          ok: Boolean(body.ok),
        });
        sendJson(res, 200, { ok });
        return;
      }

      if (pathname === '/api/handoff/last' && method === 'GET') {
        const tid = url.searchParams.get('targetId') || '';
        const proj = url.searchParams.get('project') || '';
        const last = handoffRegistry.getLastManual({ targetId: tid, project: proj });
        sendJson(res, 200, { ok: true, handoff: last });
        return;
      }

      sendJson(res, 404, { ok: false, error: 'Not found' });
    } catch (err) {
      const code = Number(err?.statusCode) || 500;
      sendJson(res, code, { ok: false, error: err?.message || 'Internal error' });
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.removeListener('error', reject);
      resolve();
    });
  });

  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  return {
    server,
    port,
    token,
    close() {
      return new Promise((resolve) => {
        server.close(() => resolve());
      });
    },
  };
}
