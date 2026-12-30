import { existsSync, statSync } from 'node:fs';
import { readdir as fsReaddir, stat as fsStat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { findTranscriptPath } from './transcript-parser.mjs';

const STOP_CONFIRM_DEBOUNCE_MS = 500;
const NO_HOOK_IDLE_RECOVERY_MS = 4000;
const POST_STOP_COOLDOWN_MS = 2500;
const THINKING_STALL_TO_ARGS_MS = 4000;
const RATE_WINDOW_MS = 4000;
const POLL_MTIME_THROTTLE_MS = 2000;
const ORPHAN_RUNNING_EXPIRE_MS = 10 * 60 * 1000;
const MAX_TRACKED_CONVERSATIONS = 48;

const TOOL_LABEL_MAP = new Map([
  ['write_file', '正在写入'],
  ['edit_file', '正在编辑'],
  ['multi_replace_file_content', '正在批量编辑'],
  ['mcp_agy-fast_fast_apply_edits', '正在批量写入'],
  ['read_file', '正在读取'],
  ['mcp_agy-fast_fast_read_slices', '正在读取片段'],
  ['mcp_agy-fast_fast_quick_outline', '正在扫描结构'],
  ['mcp_agy-fast_fast_batch_search', '正在检索代码'],
  ['grep_search', '正在检索代码'],
  ['find_by_name', '正在查找文件'],
  ['run_command', '正在执行命令'],
  ['mcp_agy-fast_fast_run_checks', '正在运行检查'],
  ['search_web', '正在检索网络'],
  ['invoke_subagent', '正在调度子代理'],
  ['ask_question', '等待你确认选项'],
]);

export function formatToolPhaseLabel(toolName, toolTarget = '') {
  const clean = String(toolName || '').trim();
  const target = String(toolTarget || '').trim();
  let verb = '正在执行工具';
  if (clean && TOOL_LABEL_MAP.has(clean)) {
    verb = TOOL_LABEL_MAP.get(clean);
  } else if (/write|edit|apply/i.test(clean)) {
    verb = '正在修改';
  } else if (/read|view|list|outline/i.test(clean)) {
    verb = '正在读取';
  } else if (/search|grep|find/i.test(clean)) {
    verb = '正在检索';
  } else if (/command|check|exec|shell/i.test(clean)) {
    verb = '正在执行';
  } else if (/browser/i.test(clean)) {
    verb = '正在操作浏览器';
  } else if (clean) {
    verb = `正在执行 ${clean}`;
  }
  return target ? `${verb} ${target}` : verb;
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

  sweepStaleSessions() {
    const now = this.nowFn();
    const boundIds = new Set(this.activeTargetBindings.values());
    for (const [cid, s] of this.sessions.entries()) {
      if (s.phase !== 'running') continue;
      if (boundIds.has(cid)) continue;
      if (s.pendingStop && now >= s.pendingStop.confirmAfterMs) {
        this._finishTurn(s, now);
        continue;
      }
      if (now - s.updatedAtMs >= ORPHAN_RUNNING_EXPIRE_MS) {
        this._finishTurn(s, now);
      }
    }
  }

  _evictIfNeeded(protectConversationId = '') {
    if (this.sessions.size <= MAX_TRACKED_CONVERSATIONS) return;
    this.sweepStaleSessions();
    if (this.sessions.size <= MAX_TRACKED_CONVERSATIONS) return;

    const boundIds = new Set(this.activeTargetBindings.values());
    if (protectConversationId) boundIds.add(protectConversationId);

    const pickOldest = (skipRunning) => {
      let oldestKey = '';
      let oldestTs = Infinity;
      for (const [k, s] of this.sessions.entries()) {
        if (boundIds.has(k)) continue;
        if (skipRunning && s.phase === 'running') continue;
        if (s.updatedAtMs < oldestTs) {
          oldestTs = s.updatedAtMs;
          oldestKey = k;
        }
      }
      return oldestKey;
    };

    while (this.sessions.size > MAX_TRACKED_CONVERSATIONS) {
      const victim = pickOldest(true) || pickOldest(false);
      if (!victim) break;
      this.sessions.delete(victim);
      this.knownFrontendSessions.delete(victim);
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
        subStage: 'idle',
        turnEpoch: 0,
        turnStartedAtMs: 0,
        lastFinishedAtMs: 0,
        lastHookAtMs: 0,
        lastStreamAtMs: 0,
        lastDomGrowthAtMs: 0,
        lastThinkingGrowthAtMs: 0,
        lastResponseGrowthAtMs: 0,
        thinkingActive: false,
        thinkingExpanded: false,
        thinkingActiveSinceMs: 0,
        waitingForUser: false,
        waitingLabel: '',
        agentWorkingDom: false,
        domFocusLabel: '',
        domStageHint: '',
        runningToolCount: 0,
        lastThinkingCharCount: -1,
        lastResponseCharCount: -1,
        lastTranscriptMtimeMs: 0,
        lastTranscriptSize: 0,
        lastChunksBytes: 0,
        lastPollMtimeAtMs: 0,
        pollingTranscript: false,
        chunkDirMtimes: { transcript: 0, transcript_full: 0 },
        chunkDirBytes: { transcript: 0, transcript_full: 0 },
        lastContentCharCount: -1,
        generatedCharsThisTurn: 0,
        streamBytesThisTurn: 0,
        thinkingSamples: [],
        responseSamples: [],
        charSamples: [],
        byteSamples: [],
        activeToolName: '',
        activeToolSummary: '',
        activeToolTarget: '',
        activeStepTitle: '',
        stageLabel: '',
        stepsDone: 0,
        stepsTotal: 0,
        stopButtonPresent: false,
        stopButtonMissingSinceMs: 0,
        pendingStop: null,
        transcriptPath: '',
        workspacePaths: [],
        prediction: null,
        updatedAtMs: now,
      };
      this.sessions.set(cid, s);
      this._evictIfNeeded(cid);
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

  _startTurnIfIdle(s, now, label = '思考中') {
    if (s.phase !== 'running') {
      s.phase = 'running';
      s.subStage = 'thinking';
      s.turnEpoch += 1;
      s.turnStartedAtMs = now;
      s.generatedCharsThisTurn = 0;
      s.streamBytesThisTurn = 0;
      s.thinkingSamples = [];
      s.responseSamples = [];
      s.charSamples = [];
      s.byteSamples = [];
      s.thinkingActive = false;
      s.thinkingExpanded = false;
      s.thinkingActiveSinceMs = 0;
      s.waitingForUser = false;
      s.waitingLabel = '';
      s.agentWorkingDom = false;
      s.domFocusLabel = '';
      s.domStageHint = '';
      s.runningToolCount = 0;
      s.lastThinkingGrowthAtMs = 0;
      s.lastResponseGrowthAtMs = 0;
      s.lastThinkingCharCount = 0;
      s.lastResponseCharCount = 0;
      s.activeToolName = '';
      s.activeToolSummary = '';
      s.activeToolTarget = '';
      s.activeStepTitle = '';
      s.stepsDone = 0;
      s.stepsTotal = 0;
      s.stageLabel = label;
      s.stopButtonMissingSinceMs = 0;
      s.pendingStop = null;
      s.lastHookAtMs = Math.max(s.lastHookAtMs, now);
      s.prediction = null;
    }
  }

  _finishTurn(s, now) {
    s.phase = 'idle';
    s.subStage = 'idle';
    s.lastFinishedAtMs = now;
    s.activeToolName = '';
    s.activeToolSummary = '';
    s.activeToolTarget = '';
    s.stageLabel = '';
    s.thinkingActive = false;
    s.thinkingExpanded = false;
    s.thinkingActiveSinceMs = 0;
    s.waitingForUser = false;
    s.waitingLabel = '';
    s.agentWorkingDom = false;
    s.domFocusLabel = '';
    s.domStageHint = '';
    s.runningToolCount = 0;
    s.thinkingSamples = [];
    s.responseSamples = [];
    s.charSamples = [];
    s.byteSamples = [];
    s.lastThinkingCharCount = 0;
    s.lastResponseCharCount = 0;
    s.stopButtonMissingSinceMs = 0;
    s.pendingStop = null;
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
      this._startTurnIfIdle(s, now, '思考中');
      s.subStage = 'thinking';
      s.waitingForUser = false;
      s.waitingLabel = '';
      s.pendingStop = null;
      s.stopButtonMissingSinceMs = 0;
      s.activeToolName = '';
      s.activeToolSummary = '';
      s.activeToolTarget = '';
      s.responseSamples = [];
      s.lastResponseGrowthAtMs = 0;
      s.stageLabel = '思考中';
      return { accepted: true, shouldPredict: false, shouldPrewarm: this.isKnownFrontendSession(cid), turnEpoch: s.turnEpoch };
    }

    if (event === 'PreToolUse') {
      this._startTurnIfIdle(s, now, '正在执行工具');
      s.subStage = 'tool_running';
      s.waitingForUser = false;
      s.waitingLabel = '';
      s.pendingStop = null;
      s.stopButtonMissingSinceMs = 0;
      const toolName = String(payload.toolCall?.name || '').trim();
      const summary = String(payload.toolCall?.args?.toolSummary || '').trim();
      const target = String(payload.toolCall?.args?.toolTarget || '').trim();
      s.activeToolName = toolName;
      s.activeToolSummary = summary;
      s.activeToolTarget = target;
      s.stageLabel = target ? formatToolPhaseLabel(toolName, target) : (summary || formatToolPhaseLabel(toolName));
      return { accepted: true, shouldPredict: false, turnEpoch: s.turnEpoch };
    }

    if (event === 'PostToolUse') {
      if (s.phase === 'running') {
        s.subStage = 'thinking';
        s.pendingStop = null;
        s.stopButtonMissingSinceMs = 0;
        s.activeToolName = '';
        s.activeToolSummary = '';
        s.activeToolTarget = '';
        s.responseSamples = [];
        s.lastResponseGrowthAtMs = 0;
        s.stageLabel = '整理工具结果';
      }
      return { accepted: true, shouldPredict: false, turnEpoch: s.turnEpoch };
    }

    if (event === 'Stop') {
      const reason = String(payload.terminationReason || '').trim();
      const isNormal = !reason || reason === 'NO_TOOL_CALL';
      if (s.phase !== 'running') {
        const turnEpoch = s.turnEpoch;
        const shouldPredict = isNormal && this.isKnownFrontendSession(cid) && now - s.lastFinishedAtMs > 500;
        return { accepted: true, shouldPredict, turnEpoch };
      }
      s.pendingStop = {
        reason,
        isNormal,
        turnEpoch: s.turnEpoch,
        atMs: now,
        confirmAfterMs: now + STOP_CONFIRM_DEBOUNCE_MS,
      };
      return { accepted: true, shouldPredict: false, deferredStop: true, turnEpoch: s.turnEpoch };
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

  recordFrontendHeartbeat(payload = {}, { staleWarnSec = 15 } = {}) {
    const targetId = String(payload.targetId || '').trim();
    const cid = String(payload.conversationId || '').trim();
    if (targetId) {
      this.bindTargetConversation(targetId, cid);
    }
    if (!cid) return null;

    const now = this.nowFn();
    const s = this.getOrCreate(cid);
    if (payload.hidden === true) {
      let shouldPredict = false;
      let finishedTurnEpoch = s.turnEpoch;
      if (s.phase === 'running' && s.pendingStop && now >= s.pendingStop.confirmAfterMs) {
        const ps = s.pendingStop;
        finishedTurnEpoch = ps.turnEpoch || s.turnEpoch;
        shouldPredict = Boolean(ps.isNormal && this.isKnownFrontendSession(cid));
        this._finishTurn(s, now);
      }
      s.updatedAtMs = now;
      return { snapshot: this.getSnapshot(cid, { staleWarnSec }), shouldPredict, turnEpoch: finishedTurnEpoch };
    }

    const stopPresent = Boolean(payload.stopButtonPresent);
    const agentWorkingDom = Boolean(payload.agentWorkingDom);
    s.stopButtonPresent = stopPresent;
    s.agentWorkingDom = agentWorkingDom;
    s.domFocusLabel = typeof payload.domFocusLabel === 'string' ? payload.domFocusLabel.trim().slice(0, 60) : '';

    if (Number.isFinite(payload.stepsDone) && Number.isFinite(payload.stepsTotal) && payload.stepsTotal > 0) {
      s.stepsDone = Math.max(0, Math.min(payload.stepsTotal, Math.round(payload.stepsDone)));
      s.stepsTotal = Math.round(payload.stepsTotal);
      s.activeStepTitle = typeof payload.activeStepTitle === 'string' ? payload.activeStepTitle.trim().slice(0, 60) : '';
    } else if (payload.stepsTotal === 0) {
      s.stepsDone = 0;
      s.stepsTotal = 0;
      s.activeStepTitle = '';
    }

    const rawThinkCount = Number(payload.thinkingCharCount);
    const hasThinkCount = Number.isFinite(rawThinkCount) && rawThinkCount >= 0;
    let thinkDelta = 0;
    if (hasThinkCount) {
      if (s.lastThinkingCharCount >= 0 && rawThinkCount > s.lastThinkingCharCount) {
        thinkDelta = rawThinkCount - s.lastThinkingCharCount;
      }
      s.lastThinkingCharCount = rawThinkCount;
    }

    const rawRespCount = Number(payload.responseCharCount);
    const hasRespCount = Number.isFinite(rawRespCount) && rawRespCount >= 0;
    let respDelta = 0;
    if (hasRespCount) {
      if (s.lastResponseCharCount >= 0 && rawRespCount > s.lastResponseCharCount) {
        respDelta = rawRespCount - s.lastResponseCharCount;
      }
      s.lastResponseCharCount = rawRespCount;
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

    const thinkActive = Boolean(payload.thinkingActive);
    const thinkExpanded = Boolean(payload.thinkingExpanded);
    if (thinkActive && respDelta === 0) {
      if (!s.thinkingActive) {
        s.thinkingActiveSinceMs = now;
      }
      s.thinkingActive = true;
      s.thinkingExpanded = thinkExpanded;
      s.responseSamples = [];
      s.lastResponseGrowthAtMs = 0;
      if (s.phase === 'running' && !s.activeToolName && s.runningToolCount === 0) {
        s.subStage = 'thinking';
        if (!s.stageLabel || s.stageLabel === '正在输出回复' || s.stageLabel === '整理工具结果') {
          s.stageLabel = '思考中';
        }
      }
    } else {
      s.thinkingActive = false;
      s.thinkingExpanded = false;
      s.thinkingActiveSinceMs = 0;
    }

    s.waitingForUser = Boolean(payload.waitingForUser);
    s.waitingLabel = typeof payload.waitingLabel === 'string' ? payload.waitingLabel.trim().slice(0, 40) : '';
    s.runningToolCount = Number.isFinite(payload.runningToolCount) ? Math.max(0, Math.round(payload.runningToolCount)) : 0;

    if (respDelta > 0) {
      s.lastResponseGrowthAtMs = now;
      s.lastDomGrowthAtMs = now;
      if (s.phase === 'running') {
        s.stopButtonMissingSinceMs = 0;
        s.generatedCharsThisTurn += respDelta;
        this._pushRateSample(s.responseSamples, now, respDelta);
        this._pushRateSample(s.charSamples, now, respDelta);
        if (!s.activeToolName && s.runningToolCount === 0) {
          s.subStage = 'responding';
          s.stageLabel = '正在输出回复';
        }
      }
    } else if (thinkActive && thinkDelta > 0) {
      s.lastThinkingGrowthAtMs = now;
      s.lastDomGrowthAtMs = now;
      s.responseSamples = [];
      s.lastResponseGrowthAtMs = 0;
      if (s.phase === 'running') {
        s.stopButtonMissingSinceMs = 0;
        s.generatedCharsThisTurn += thinkDelta;
        this._pushRateSample(s.thinkingSamples, now, thinkDelta);
        this._pushRateSample(s.charSamples, now, thinkDelta);
        if (!s.activeToolName && s.runningToolCount === 0) {
          s.subStage = 'thinking';
          s.stageLabel = '思考中';
        }
      }
    } else if (charDelta > 0 || payload.contentGrew) {
      s.lastDomGrowthAtMs = now;
      if (s.phase === 'running') {
        s.stopButtonMissingSinceMs = 0;
        if (charDelta > 0) {
          s.generatedCharsThisTurn += charDelta;
          this._pushRateSample(s.charSamples, now, charDelta);
        }
      }
    }

    const domHint = typeof payload.domStageHint === 'string' ? payload.domStageHint.trim().slice(0, 60) : '';
    const prevDomHint = s.domStageHint;
    s.domStageHint = domHint;
    if (!domHint && s.runningToolCount === 0 && s.activeToolName && s.phase === 'running' && (thinkActive || respDelta > 0)) {
      s.activeToolName = '';
      s.activeToolSummary = '';
      s.activeToolTarget = '';
      if (respDelta > 0) {
        s.subStage = 'responding';
        s.stageLabel = '正在输出回复';
      } else {
        s.subStage = 'thinking';
        s.stageLabel = '思考中';
      }
    }
    if (domHint && s.phase === 'running' && !s.activeToolName) {
      s.stopButtonMissingSinceMs = 0;
      s.subStage = 'tool_running';
      s.stageLabel = s.runningToolCount > 1 ? `并行执行 ${s.runningToolCount} 项 ${domHint}` : `正在执行 ${domHint}`;
      if (domHint !== prevDomHint) {
        s.lastDomGrowthAtMs = now;
      }
    } else if (!domHint && !s.activeToolName && s.runningToolCount === 0 && s.phase === 'running' && s.subStage === 'tool_running') {
      s.subStage = 'thinking';
      s.stageLabel = s.domFocusLabel || '思考中';
    }

    let shouldPredict = false;
    let finishedTurnEpoch = s.turnEpoch;

    const uiRunning = stopPresent || agentWorkingDom;
    const hasLiveEvidence =
      agentWorkingDom ||
      Boolean(s.activeToolName) ||
      Boolean(domHint) ||
      s.waitingForUser ||
      s.runningToolCount > 0 ||
      thinkActive ||
      respDelta > 0 ||
      thinkDelta > 0 ||
      charDelta > 0 ||
      Boolean(payload.contentGrew) ||
      (s.lastStreamAtMs > 0 && now - s.lastStreamAtMs < 2500);

    if (uiRunning) {
      s.stopButtonMissingSinceMs = 0;
      if (s.phase !== 'running') {
        const inCooldown = s.lastFinishedAtMs > 0 && now - s.lastFinishedAtMs < POST_STOP_COOLDOWN_MS;
        if (!inCooldown) {
          const initLabel = domHint
            ? (s.runningToolCount > 1 ? `并行执行 ${s.runningToolCount} 项 ${domHint}` : `正在执行 ${domHint}`)
            : (s.domFocusLabel || '思考中');
          this._startTurnIfIdle(s, now, initLabel);
          s.agentWorkingDom = agentWorkingDom;
          s.domFocusLabel = typeof payload.domFocusLabel === 'string' ? payload.domFocusLabel.trim().slice(0, 60) : '';
          s.domStageHint = domHint;
          s.runningToolCount = Number.isFinite(payload.runningToolCount) ? Math.max(0, Math.round(payload.runningToolCount)) : 0;
          if (domHint) s.subStage = 'tool_running';
        }
      }
    } else if (s.phase === 'running') {
      if (s.pendingStop) {
        if (s.stopButtonMissingSinceMs === 0) {
          s.stopButtonMissingSinceMs = now;
        }
        const pastConfirm = now >= s.pendingStop.confirmAfterMs;
        const quietEnough = !hasLiveEvidence && now - s.stopButtonMissingSinceMs >= STOP_CONFIRM_DEBOUNCE_MS;
        if (pastConfirm || quietEnough) {
          const ps = s.pendingStop;
          finishedTurnEpoch = ps.turnEpoch || s.turnEpoch;
          shouldPredict = Boolean(ps.isNormal && this.isKnownFrontendSession(cid));
          this._finishTurn(s, now);
        }
      } else if (hasLiveEvidence) {
        s.stopButtonMissingSinceMs = 0;
      } else {
        if (s.stopButtonMissingSinceMs === 0) {
          s.stopButtonMissingSinceMs = now;
        }
        const noRecentActivity =
          now - s.stopButtonMissingSinceMs >= NO_HOOK_IDLE_RECOVERY_MS &&
          now - Math.max(s.lastHookAtMs, s.lastDomGrowthAtMs, s.lastStreamAtMs, s.lastTranscriptMtimeMs) >= NO_HOOK_IDLE_RECOVERY_MS;
        if (noRecentActivity) {
          const hadSubstantiveReply = s.lastResponseGrowthAtMs > 0 || s.generatedCharsThisTurn >= 20;
          finishedTurnEpoch = s.turnEpoch;
          shouldPredict = Boolean(hadSubstantiveReply && this.isKnownFrontendSession(cid));
          this._finishTurn(s, now);
        }
      }
    }

    s.updatedAtMs = now;
    return { snapshot: this.getSnapshot(cid, { staleWarnSec }), shouldPredict, turnEpoch: finishedTurnEpoch };
  }

  pollTranscriptMtime(conversationId) {
    const s = this.sessions.get(String(conversationId || '').trim());
    if (!s || s.phase !== 'running') return;
    const now = this.nowFn();
    if (s.pollingTranscript || (s.lastPollMtimeAtMs > 0 && now - s.lastPollMtimeAtMs < POLL_MTIME_THROTTLE_MS)) {
      return;
    }
    if (!s.transcriptPath) {
      const found = this.findTranscriptFn(s.conversationId);
      if (found) s.transcriptPath = found;
    }
    if (!s.transcriptPath) return;

    s.lastPollMtimeAtMs = now;
    s.pollingTranscript = true;
    const tp = s.transcriptPath;
    const useCustomStat = this.statFn !== statSync;

    const runPoll = async () => {
      try {
        const st = useCustomStat ? this.statFn(tp) : await fsStat(tp);
        const pollNow = this.nowFn();
        if (s.phase !== 'running') return;
        if (s.lastTranscriptSize > 0 && st.size > s.lastTranscriptSize) {
          const delta = st.size - s.lastTranscriptSize;
          s.streamBytesThisTurn += delta;
          this._pushRateSample(s.byteSamples, pollNow, delta);
          s.lastStreamAtMs = pollNow;
        }
        if (st.size !== s.lastTranscriptSize || st.mtimeMs > s.lastTranscriptMtimeMs) {
          s.lastTranscriptSize = st.size;
          s.lastTranscriptMtimeMs = Math.max(s.lastTranscriptMtimeMs, st.mtimeMs);
        }

        let chunksTotalBytes = 0;
        let chunksMaxMtime = 0;
        const baseDir = dirname(tp);
        for (const sub of ['transcript', 'transcript_full']) {
          const dirPath = join(baseDir, 'chunks', sub);
          let dst;
          try {
            dst = useCustomStat ? this.statFn(dirPath) : await fsStat(dirPath);
          } catch {
            continue;
          }
          if (dst.mtimeMs > chunksMaxMtime) chunksMaxMtime = dst.mtimeMs;
          if (dst.mtimeMs !== s.chunkDirMtimes[sub]) {
            let subBytes = 0;
            try {
              const entries = await fsReaddir(dirPath);
              for (const entry of entries) {
                try {
                  const fst = useCustomStat ? this.statFn(join(dirPath, entry)) : await fsStat(join(dirPath, entry));
                  subBytes += Number(fst.size || 0);
                  if (fst.mtimeMs > chunksMaxMtime) chunksMaxMtime = fst.mtimeMs;
                } catch {
                  // 忽略并发写中单文件读取误差
                }
              }
            } catch {
              // 忽略并发写中目录枚举误差
            }
            s.chunkDirMtimes[sub] = dst.mtimeMs;
            s.chunkDirBytes[sub] = subBytes;
          }
          chunksTotalBytes += s.chunkDirBytes[sub] || 0;
        }

        if (s.lastChunksBytes > 0 && chunksTotalBytes > s.lastChunksBytes) {
          const cDelta = chunksTotalBytes - s.lastChunksBytes;
          s.streamBytesThisTurn += cDelta;
          this._pushRateSample(s.byteSamples, pollNow, cDelta);
          s.lastStreamAtMs = pollNow;
        }
        if (chunksTotalBytes > 0) {
          s.lastChunksBytes = chunksTotalBytes;
        }
        if (chunksMaxMtime > s.lastTranscriptMtimeMs) {
          s.lastTranscriptMtimeMs = chunksMaxMtime;
        }
      } catch {
        // 忽略瞬时读取异常
      } finally {
        s.pollingTranscript = false;
      }
    };

    void runPoll();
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
        subStage: 'idle',
        turnEpoch: 0,
        lastFinishedAtMs: 0,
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
    const percent = s.stepsTotal > 0 ? Math.round((s.stepsDone / s.stepsTotal) * 100) : null;

    const thinkingCps = s.phase === 'running' ? this._computeWindowRate(s.thinkingSamples, now) : 0;
    const responseCps = s.phase === 'running' ? this._computeWindowRate(s.responseSamples, now) : 0;
    const fallbackCps = s.phase === 'running' ? this._computeWindowRate(s.charSamples, now) : 0;
    const liveBytesPerSec = s.phase === 'running' ? this._computeWindowRate(s.byteSamples, now) : 0;

    let subStage = s.phase === 'running' ? s.subStage : 'idle';
    let effectiveStage = s.stageLabel || (s.phase === 'running' ? (s.activeStepTitle || '思考中') : '');
    let liveCharsPerSec = fallbackCps;

    if (s.phase === 'running') {
      const noActiveTool = !s.activeToolName && subStage !== 'tool_running' && s.runningToolCount === 0;
      const respRecent = s.lastResponseGrowthAtMs > 0 && now - s.lastResponseGrowthAtMs < 3500;
      const thinkRecent = s.lastThinkingGrowthAtMs > 0 && now - s.lastThinkingGrowthAtMs < THINKING_STALL_TO_ARGS_MS;
      const thinkStallAnchor = Math.max(s.lastThinkingGrowthAtMs, s.thinkingActiveSinceMs, s.turnStartedAtMs);
      const thinkStalledMs = s.thinkingActive && thinkStallAnchor > 0 ? now - thinkStallAnchor : 0;

      if (s.waitingForUser) {
        subStage = 'waiting_user';
        effectiveStage = s.waitingLabel || '等待你确认操作';
        liveCharsPerSec = 0;
      } else if (s.activeToolName || Boolean(s.domStageHint) || s.runningToolCount > 0) {
        subStage = 'tool_running';
        if (!s.activeToolName && s.domStageHint) {
          effectiveStage = s.runningToolCount > 1 ? `并行执行 ${s.runningToolCount} 项 ${s.domStageHint}` : `正在执行 ${s.domStageHint}`;
        }
      } else if (respRecent || responseCps >= 1) {
        subStage = 'responding';
        effectiveStage = '正在输出回复';
        liveCharsPerSec = responseCps || fallbackCps;
      } else if (noActiveTool && s.thinkingActive && s.thinkingExpanded && !thinkRecent && thinkStalledMs >= THINKING_STALL_TO_ARGS_MS) {
        subStage = 'tool_args_generating';
        const waitSec = Math.max(1, Math.floor(thinkStalledMs / 1000));
        effectiveStage = `思考已停，后台生成工具参数或代码 ${waitSec}s`;
        liveCharsPerSec = 0;
      } else if (noActiveTool && s.thinkingActive && !s.thinkingExpanded) {
        subStage = 'thinking';
        const activeSec = Math.max(1, Math.floor(thinkStalledMs / 1000));
        effectiveStage = activeSec >= 6 ? `思考或生成工具参数中 ${activeSec}s` : (s.domFocusLabel || '思考中');
        liveCharsPerSec = thinkingCps;
      } else if (s.thinkingActive) {
        subStage = 'thinking';
        effectiveStage = '思考中';
        liveCharsPerSec = thinkingCps;
      } else if (thinkRecent || thinkingCps >= 1) {
        subStage = 'thinking';
        effectiveStage = '思考中';
        liveCharsPerSec = thinkingCps;
      } else if (s.agentWorkingDom && s.domFocusLabel) {
        subStage = 'working_focus';
        effectiveStage = s.domFocusLabel;
        liveCharsPerSec = 0;
      }
    }

    const baseWarnSec = Math.max(5, Number(staleWarnSec) || 15);
    const effectiveWarnSec =
      subStage === 'waiting_user'
        ? Infinity
        : (subStage === 'tool_running' ||
            subStage === 'tool_args_generating' ||
            subStage === 'working_focus' ||
            (subStage === 'thinking' && s.thinkingActive && !s.thinkingExpanded))
          ? Math.max(baseWarnSec, 45)
          : baseWarnSec;
    const isStale = s.phase === 'running' && Number.isFinite(effectiveWarnSec) && silentSec >= effectiveWarnSec;
    const liveRateText = s.phase === 'running' ? this._formatLiveRate(liveCharsPerSec, liveBytesPerSec) : '';
    const streamActive =
      s.phase === 'running' &&
      (Boolean(liveRateText) ||
        (s.lastDomGrowthAtMs > 0 && now - s.lastDomGrowthAtMs < 4000) ||
        (s.lastTranscriptMtimeMs > 0 && now - s.lastTranscriptMtimeMs < 4000) ||
        (s.lastStreamAtMs > 0 && now - s.lastStreamAtMs < 4000));

    return {
      conversationId: s.conversationId,
      phase: s.phase,
      subStage,
      turnEpoch: s.turnEpoch,
      lastFinishedAtMs: s.lastFinishedAtMs,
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
