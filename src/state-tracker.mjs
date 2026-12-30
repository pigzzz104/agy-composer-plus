import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { findTranscriptPath } from './transcript-parser.mjs';

const STOP_CONFIRM_DEBOUNCE_MS = 600;
const STALE_NO_BUTTON_RECOVERY_MS = 30_000;
const RATE_WINDOW_MS = 4000;
const MAX_TRACKED_CONVERSATIONS = 48;

const TOOL_LABEL_MAP = new Map([
  ['write_file', '正在写入文件'],
  ['edit_file', '正在编辑文件'],
  ['multi_replace_file_content', '正在批量编辑文件'],
  ['mcp_agy-fast_fast_apply_edits', '正在批量写入改动'],
  ['read_file', '正在读取文件'],
  ['mcp_agy-fast_fast_read_slices', '正在读取代码片段'],
  ['mcp_agy-fast_fast_quick_outline', '正在扫描文件结构'],
  ['mcp_agy-fast_fast_batch_search', '正在并行检索代码'],
  ['grep_search', '正在检索代码'],
  ['find_by_name', '正在查找文件'],
  ['run_command', '正在执行终端命令'],
  ['mcp_agy-fast_fast_run_checks', '正在并行运行检查'],
  ['search_web', '正在检索网络资料'],
  ['invoke_subagent', '正在调度子代理'],
  ['ask_question', '等待你确认选项'],
]);

export function formatToolPhaseLabel(toolName) {
  const clean = String(toolName || '').trim();
  if (!clean) return '正在执行工具';
  if (TOOL_LABEL_MAP.has(clean)) return TOOL_LABEL_MAP.get(clean);
  if (/write|edit|apply/i.test(clean)) return '正在修改文件';
  if (/read|view|list|outline/i.test(clean)) return '正在读取资料';
  if (/search|grep|find/i.test(clean)) return '正在检索信息';
  if (/command|check|exec|shell/i.test(clean)) return '正在执行命令';
  if (/browser/i.test(clean)) return '正在操作浏览器';
  return `正在执行 ${clean}`;
}

export class StateTracker {
  constructor({ nowFn = () => Date.now(), findTranscriptFn = findTranscriptPath, statFn = statSync } = {}) {
    this.nowFn = nowFn;
    this.findTranscriptFn = findTranscriptFn;
    this.statFn = statFn;
    this.sessions = new Map();
    this.knownFrontendSessions = new Set();
    this.activeTargetBindings = new Map();
  }

  _evictIfNeeded() {
    if (this.sessions.size <= MAX_TRACKED_CONVERSATIONS) return;
    let oldestKey = '';
    let oldestTs = Infinity;
    for (const [k, s] of this.sessions.entries()) {
      if (s.phase === 'running') continue;
      if (s.updatedAtMs < oldestTs) {
        oldestTs = s.updatedAtMs;
        oldestKey = k;
      }
    }
    if (oldestKey) {
      this.sessions.delete(oldestKey);
    }
  }

  getOrCreate(conversationId) {
    const cid = String(conversationId || '').trim();
    if (!cid) return null;
    let s = this.sessions.get(cid);
    if (!s) {
      const now = this.nowFn();
      s = {
        conversationId: cid,
        phase: 'idle',
        turnEpoch: 0,
        turnStartedAtMs: 0,
        lastHookAtMs: 0,
        lastStreamAtMs: 0,
        lastDomGrowthAtMs: 0,
        lastTranscriptMtimeMs: 0,
        lastTranscriptSize: 0,
        lastChunksBytes: 0,
        lastContentCharCount: -1,
        generatedCharsThisTurn: 0,
        streamBytesThisTurn: 0,
        charSamples: [],
        byteSamples: [],
        activeToolName: '',
        activeToolSummary: '',
        activeStepTitle: '',
        stageLabel: '',
        stepsDone: 0,
        stepsTotal: 0,
        stopButtonPresent: false,
        stopButtonMissingSinceMs: 0,
        pendingStopTimerAtMs: 0,
        deferredStop: null,
        transcriptPath: '',
        workspacePaths: [],
        prediction: null,
        updatedAtMs: now,
      };
      this.sessions.set(cid, s);
      this._evictIfNeeded();
    }
    return s;
  }

  bindTargetConversation(targetId, conversationId) {
    const tid = String(targetId || '').trim();
    const cid = String(conversationId || '').trim();
    if (!tid) return;
    if (cid) {
      this.activeTargetBindings.set(tid, cid);
      this.knownFrontendSessions.add(cid);
      this.getOrCreate(cid);
    } else {
      this.activeTargetBindings.delete(tid);
    }
  }

  unbindTarget(targetId) {
    this.activeTargetBindings.delete(String(targetId || '').trim());
  }

  getBoundConversation(targetId) {
    return this.activeTargetBindings.get(String(targetId || '').trim()) || '';
  }

  isKnownFrontendSession(conversationId) {
    return this.knownFrontendSessions.has(String(conversationId || '').trim());
  }

  _pushRateSample(samples, now, delta) {
    if (delta > 0) {
      samples.push({ ts: now, delta });
    }
    const cutoff = now - RATE_WINDOW_MS;
    while (samples.length > 0 && samples[0].ts < cutoff) {
      samples.shift();
    }
  }

  _computeWindowRate(samples, now) {
    const cutoff = now - RATE_WINDOW_MS;
    while (samples.length > 0 && samples[0].ts < cutoff) {
      samples.shift();
    }
    if (samples.length === 0) return 0;
    let total = 0;
    for (const item of samples) total += item.delta;
    const spanMs = Math.max(1000, now - samples[0].ts + 500);
    return total / (spanMs / 1000);
  }

  _formatLiveRate(charsPerSec, bytesPerSec) {
    if (charsPerSec >= 1) {
      return `${Math.round(charsPerSec)} 字/s`;
    }
    if (bytesPerSec >= 1024) {
      return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
    }
    if (bytesPerSec >= 64) {
      return `${Math.round(bytesPerSec)} B/s`;
    }
    return '';
  }

  _startTurnIfIdle(s, now, label = '模型思考中') {
    if (s.phase !== 'running') {
      s.phase = 'running';
      s.turnEpoch += 1;
      s.turnStartedAtMs = now;
      s.generatedCharsThisTurn = 0;
      s.streamBytesThisTurn = 0;
      s.charSamples = [];
      s.byteSamples = [];
      s.activeToolName = '';
      s.activeToolSummary = '';
      s.stageLabel = label;
      s.stopButtonMissingSinceMs = 0;
      s.pendingStopTimerAtMs = 0;
      s.deferredStop = null;
      s.lastHookAtMs = Math.max(s.lastHookAtMs, now);
      s.prediction = null;
    }
  }

  _finishTurn(s, now) {
    s.phase = 'idle';
    s.activeToolName = '';
    s.activeToolSummary = '';
    s.stageLabel = '';
    s.charSamples = [];
    s.byteSamples = [];
    s.stopButtonMissingSinceMs = 0;
    s.pendingStopTimerAtMs = 0;
    s.deferredStop = null;
    s.updatedAtMs = now;
  }

  recordHookEvent(payload = {}) {
    const cid = String(payload.conversationId || '').trim();
    const event = String(payload.hookEventName || '').trim();
    if (!cid || !event) return { accepted: false, shouldPredict: false };

    const now = this.nowFn();
    const s = this.getOrCreate(cid);
    if (payload.transcriptPath) {
      s.transcriptPath = String(payload.transcriptPath).trim();
    }
    if (Array.isArray(payload.workspacePaths) && payload.workspacePaths.length > 0) {
      s.workspacePaths = payload.workspacePaths.map((x) => String(x || '').trim()).filter(Boolean);
    }
    s.lastHookAtMs = now;
    s.updatedAtMs = now;

    if (event === 'PreInvocation') {
      this._startTurnIfIdle(s, now, '模型思考中');
      s.deferredStop = null;
      s.pendingStopTimerAtMs = 0;
      s.activeToolName = '';
      s.activeToolSummary = '';
      s.stageLabel = '模型思考中';
      return { accepted: true, shouldPredict: false, turnEpoch: s.turnEpoch };
    }

    if (event === 'PreToolUse') {
      this._startTurnIfIdle(s, now, '正在执行工具');
      s.deferredStop = null;
      s.pendingStopTimerAtMs = 0;
      const toolName = String(payload.toolCall?.name || '').trim();
      const summary = String(payload.toolCall?.args?.toolSummary || '').trim();
      s.activeToolName = toolName;
      s.activeToolSummary = summary;
      s.stageLabel = summary || formatToolPhaseLabel(toolName);
      return { accepted: true, shouldPredict: false, turnEpoch: s.turnEpoch };
    }

    if (event === 'PostToolUse') {
      if (s.phase === 'running') {
        s.activeToolName = '';
        s.activeToolSummary = '';
        s.stageLabel = '正在汇总工具结果';
      }
      return { accepted: true, shouldPredict: false, turnEpoch: s.turnEpoch };
    }

    if (event === 'Stop') {
      const reason = String(payload.terminationReason || '').trim();
      const isNormal = !reason || reason === 'NO_TOOL_CALL';
      if (s.stopButtonPresent && s.phase === 'running' && now - s.turnStartedAtMs < 4000) {
        s.pendingStopTimerAtMs = now + 300;
        s.deferredStop = { reason, isNormal, turnEpoch: s.turnEpoch, atMs: now };
        return { accepted: true, shouldPredict: false, deferredStop: true, turnEpoch: s.turnEpoch };
      }
      const turnEpoch = s.turnEpoch;
      this._finishTurn(s, now);
      const shouldPredict = isNormal && this.isKnownFrontendSession(cid);
      return { accepted: true, shouldPredict, turnEpoch };
    }

    return { accepted: true, shouldPredict: false, turnEpoch: s.turnEpoch };
  }

  recordStreamActivity(conversationId, turnEpoch, dataLength = 0) {
    const s = this.sessions.get(String(conversationId || '').trim());
    if (!s || s.phase !== 'running') return false;
    if (Number.isInteger(turnEpoch) && turnEpoch > 0 && s.turnEpoch !== turnEpoch) {
      return false;
    }
    const bytes = Math.max(0, Number(dataLength) || 0);
    if (bytes <= 0) return false;
    const now = this.nowFn();
    s.lastStreamAtMs = now;
    s.streamBytesThisTurn += bytes;
    this._pushRateSample(s.byteSamples, now, bytes);
    if (!s.activeToolName) {
      s.stageLabel = '正在接收模型输出';
    }
    s.updatedAtMs = now;
    return true;
  }

  recordFrontendHeartbeat(payload = {}) {
    const targetId = String(payload.targetId || '').trim();
    const cid = String(payload.conversationId || '').trim();
    if (targetId) {
      this.bindTargetConversation(targetId, cid);
    }
    if (!cid) return null;

    const now = this.nowFn();
    const s = this.getOrCreate(cid);
    const stopPresent = Boolean(payload.stopButtonPresent);
    s.stopButtonPresent = stopPresent;

    if (Number.isFinite(payload.stepsDone) && Number.isFinite(payload.stepsTotal) && payload.stepsTotal > 0) {
      s.stepsDone = Math.max(0, Math.min(payload.stepsTotal, Math.round(payload.stepsDone)));
      s.stepsTotal = Math.round(payload.stepsTotal);
      s.activeStepTitle = typeof payload.activeStepTitle === 'string' ? payload.activeStepTitle.trim().slice(0, 60) : '';
    } else if (payload.stepsTotal === 0) {
      s.stepsDone = 0;
      s.stepsTotal = 0;
      s.activeStepTitle = '';
    }

    const rawCharCount = Number(payload.contentCharCount);
    const hasCharCount = Number.isFinite(rawCharCount) && rawCharCount >= 0;
    let charDelta = 0;
    if (hasCharCount) {
      if (s.lastContentCharCount >= 0 && rawCharCount > s.lastContentCharCount) {
        charDelta = rawCharCount - s.lastContentCharCount;
      }
      s.lastContentCharCount = rawCharCount;
    }

    if (charDelta > 0 || payload.contentGrew) {
      s.lastDomGrowthAtMs = now;
      if (s.phase === 'running') {
        if (charDelta > 0) {
          s.generatedCharsThisTurn += charDelta;
          this._pushRateSample(s.charSamples, now, charDelta);
        }
        if (!s.activeToolName) {
          s.stageLabel = '正在接收模型输出';
        }
      }
    }

    if (typeof payload.domStageHint === 'string' && payload.domStageHint.trim() && s.phase === 'running' && !s.activeToolName) {
      s.stageLabel = payload.domStageHint.trim().slice(0, 60);
    }

    let shouldPredict = false;
    let finishedTurnEpoch = s.turnEpoch;

    if (stopPresent) {
      s.stopButtonMissingSinceMs = 0;
      if (s.phase !== 'running') {
        this._startTurnIfIdle(s, now, '模型处理中');
      }
    } else if (s.phase === 'running') {
      const recentDeferredStop = s.deferredStop && now - s.deferredStop.atMs <= 2000;
      if (recentDeferredStop) {
        finishedTurnEpoch = s.deferredStop.turnEpoch || s.turnEpoch;
        shouldPredict = Boolean(s.deferredStop.isNormal && this.isKnownFrontendSession(cid));
        this._finishTurn(s, now);
      } else if (s.stopButtonMissingSinceMs === 0) {
        s.stopButtonMissingSinceMs = now;
      } else if (now - s.stopButtonMissingSinceMs >= STOP_CONFIRM_DEBOUNCE_MS) {
        const noRecentHook = now - s.lastHookAtMs >= STOP_CONFIRM_DEBOUNCE_MS;
        if (noRecentHook || now - s.stopButtonMissingSinceMs >= STALE_NO_BUTTON_RECOVERY_MS) {
          if (s.deferredStop && s.deferredStop.turnEpoch === s.turnEpoch) {
            finishedTurnEpoch = s.deferredStop.turnEpoch;
            shouldPredict = Boolean(s.deferredStop.isNormal && this.isKnownFrontendSession(cid));
          }
          this._finishTurn(s, now);
        }
      }
    }

    s.updatedAtMs = now;
    return { snapshot: this.getSnapshot(cid), shouldPredict, turnEpoch: finishedTurnEpoch };
  }

  pollTranscriptMtime(conversationId) {
    const s = this.sessions.get(String(conversationId || '').trim());
    if (!s || s.phase !== 'running') return;
    if (!s.transcriptPath) {
      const found = this.findTranscriptFn(s.conversationId);
      if (found) s.transcriptPath = found;
    }
    if (!s.transcriptPath || !existsSync(s.transcriptPath)) return;
    const now = this.nowFn();
    try {
      const st = this.statFn(s.transcriptPath);
      if (s.lastTranscriptSize > 0 && st.size > s.lastTranscriptSize) {
        const delta = st.size - s.lastTranscriptSize;
        s.streamBytesThisTurn += delta;
        this._pushRateSample(s.byteSamples, now, delta);
        s.lastStreamAtMs = now;
      }
      if (st.size !== s.lastTranscriptSize || st.mtimeMs > s.lastTranscriptMtimeMs) {
        s.lastTranscriptSize = st.size;
        s.lastTranscriptMtimeMs = Math.max(s.lastTranscriptMtimeMs, st.mtimeMs);
      }
      let chunksTotalBytes = 0;
      let chunksMaxMtime = 0;
      for (const sub of ['transcript', 'transcript_full']) {
        const dirPath = join(dirname(s.transcriptPath), 'chunks', sub);
        if (!existsSync(dirPath)) continue;
        const dst = this.statFn(dirPath);
        if (dst.mtimeMs > chunksMaxMtime) chunksMaxMtime = dst.mtimeMs;
        try {
          for (const entry of readdirSync(dirPath)) {
            const fst = this.statFn(join(dirPath, entry));
            chunksTotalBytes += Number(fst.size || 0);
            if (fst.mtimeMs > chunksMaxMtime) chunksMaxMtime = fst.mtimeMs;
          }
        } catch {
          // 忽略并发写中目录枚举误差
        }
      }
      if (s.lastChunksBytes > 0 && chunksTotalBytes > s.lastChunksBytes) {
        const cDelta = chunksTotalBytes - s.lastChunksBytes;
        s.streamBytesThisTurn += cDelta;
        this._pushRateSample(s.byteSamples, now, cDelta);
        s.lastStreamAtMs = now;
      }
      if (chunksTotalBytes > 0) {
        s.lastChunksBytes = chunksTotalBytes;
      }
      if (chunksMaxMtime > s.lastTranscriptMtimeMs) {
        s.lastTranscriptMtimeMs = chunksMaxMtime;
      }
    } catch {
      // 忽略瞬时读取异常
    }
  }

  setPrediction(conversationId, { turnEpoch, text, generatedAtMs = this.nowFn() }) {
    const s = this.getOrCreate(conversationId);
    if (!s) return false;
    if (s.phase === 'running') return false;
    if (Number.isInteger(turnEpoch) && turnEpoch !== s.turnEpoch) return false;
    s.prediction = text
      ? {
          text: String(text).trim(),
          turnEpoch: s.turnEpoch,
          generatedAtMs,
        }
      : null;
    s.updatedAtMs = generatedAtMs;
    return true;
  }

  clearPrediction(conversationId) {
    const s = this.sessions.get(String(conversationId || '').trim());
    if (s) s.prediction = null;
  }

  getTranscriptPathFor(conversationId) {
    const s = this.sessions.get(String(conversationId || '').trim());
    return this.findTranscriptFn(conversationId, { hintPath: s?.transcriptPath || '' });
  }

  getSnapshot(conversationId, { staleWarnSec = 15 } = {}) {
    const cid = String(conversationId || '').trim();
    const s = this.sessions.get(cid);
    const now = this.nowFn();
    if (!s) {
      return {
        conversationId: cid,
        phase: 'idle',
        turnEpoch: 0,
        stageLabel: '',
        activeStepTitle: '',
        stepsDone: 0,
        stepsTotal: 0,
        percent: null,
        liveCharsPerSec: 0,
        liveBytesPerSec: 0,
        liveRateText: '',
        generatedCharsThisTurn: 0,
        elapsedSec: 0,
        silentSec: 0,
        isStale: false,
        streamActive: false,
        prediction: null,
      };
    }

    if (s.phase === 'running') {
      this.pollTranscriptMtime(cid);
    }

    const lastActiveAtMs = Math.max(
      s.turnStartedAtMs,
      s.lastHookAtMs,
      s.lastStreamAtMs,
      s.lastDomGrowthAtMs,
      s.lastTranscriptMtimeMs
    );
    const elapsedSec = s.phase === 'running' && s.turnStartedAtMs > 0 ? Math.max(0, Math.floor((now - s.turnStartedAtMs) / 1000)) : 0;
    const silentSec = s.phase === 'running' && lastActiveAtMs > 0 ? Math.max(0, Math.floor((now - lastActiveAtMs) / 1000)) : 0;
    const isStale = s.phase === 'running' && silentSec >= Math.max(5, Number(staleWarnSec) || 15);
    const percent = s.stepsTotal > 0 ? Math.round((s.stepsDone / s.stepsTotal) * 100) : null;
    const liveCharsPerSec = s.phase === 'running' ? this._computeWindowRate(s.charSamples, now) : 0;
    const liveBytesPerSec = s.phase === 'running' ? this._computeWindowRate(s.byteSamples, now) : 0;
    const liveRateText = s.phase === 'running' ? this._formatLiveRate(liveCharsPerSec, liveBytesPerSec) : '';
    const streamActive =
      s.phase === 'running' &&
      (Boolean(liveRateText) ||
        (s.lastDomGrowthAtMs > 0 && now - s.lastDomGrowthAtMs < 4000) ||
        (s.lastTranscriptMtimeMs > 0 && now - s.lastTranscriptMtimeMs < 4000) ||
        (s.lastStreamAtMs > 0 && now - s.lastStreamAtMs < 4000));

    const effectiveStage =
      s.stageLabel ||
      (s.phase === 'running' ? (s.activeStepTitle || '模型处理中') : '');

    return {
      conversationId: s.conversationId,
      phase: s.phase,
      turnEpoch: s.turnEpoch,
      stageLabel: effectiveStage,
      activeStepTitle: s.activeStepTitle,
      stepsDone: s.stepsDone,
      stepsTotal: s.stepsTotal,
      percent,
      liveCharsPerSec: Math.round(liveCharsPerSec),
      liveBytesPerSec: Math.round(liveBytesPerSec),
      liveRateText,
      generatedCharsThisTurn: s.generatedCharsThisTurn,
      elapsedSec,
      silentSec,
      isStale,
      streamActive,
      prediction: s.phase === 'idle' ? s.prediction : null,
    };
  }
}
