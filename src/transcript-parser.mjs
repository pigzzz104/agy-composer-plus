import { existsSync } from 'node:fs';
import { open as fsOpen, readFile as fsReadFile, stat as fsStat } from 'node:fs/promises';
import { resolveTranscriptCandidates } from './paths.mjs';

const RECENT_TURNS_CACHE_MAX = 12;
const recentTurnsCache = new Map();

function delayMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function findTranscriptPath(conversationId, { hintPath = '', env = process.env, homeDir } = {}) {
  const cleanHint = String(hintPath || '').trim();
  if (cleanHint && existsSync(cleanHint)) return cleanHint;
  const candidates = resolveTranscriptCandidates(conversationId, env, homeDir);
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return '';
}

export function extractCleanUserText(rawContent) {
  const text = String(rawContent || '').trim();
  if (!text) return '';
  const reqMatch = text.match(/<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/i);
  if (reqMatch) {
    return reqMatch[1].trim();
  }
  const stripped = text
    .replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/gi, '')
    .replace(/<USER_SETTINGS_CHANGE>[\s\S]*?<\/USER_SETTINGS_CHANGE>/gi, '')
    .replace(/<SYSTEM_MESSAGE>[\s\S]*?<\/SYSTEM_MESSAGE>/gi, '')
    .trim();
  return stripped;
}

function extractAssistantText(entry) {
  if (!entry || typeof entry !== 'object') return '';
  const candidates = [entry.response, entry.content, entry.text, entry.message];
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim()) return c.trim();
  }
  return '';
}

function extractToolNames(entry) {
  const names = [];
  const calls = Array.isArray(entry?.tool_calls)
    ? entry.tool_calls
    : Array.isArray(entry?.toolCalls)
      ? entry.toolCalls
      : [];
  for (const call of calls) {
    const name = String(call?.name || call?.tool_name || call?.function?.name || '').trim();
    if (name) names.push(name);
  }
  const single = String(entry?.tool_name || entry?.toolName || '').trim();
  if (single) names.push(single);
  return names;
}

function parseJsonlSnapshot(rawText) {
  const lines = String(rawText || '').split(/\r?\n/);
  const records = [];
  let skippedLines = 0;
  let lastLineBroken = false;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        records.push(parsed);
      } else {
        skippedLines += 1;
      }
    } catch {
      skippedLines += 1;
      if (i === lines.length - 1 || lines.slice(i + 1).every((l) => !l.trim())) {
        lastLineBroken = true;
      }
    }
  }
  return { records, skippedLines, lastLineBroken };
}

export async function readTranscriptRecords(transcriptPath, { retryDelayMs = 150 } = {}) {
  if (!transcriptPath || !existsSync(transcriptPath)) {
    return { ok: false, path: transcriptPath || '', records: [], skippedLines: 0, mtimeMs: 0, size: 0 };
  }
  const readOnce = async () => {
    const stat = await fsStat(transcriptPath);
    const raw = await fsReadFile(transcriptPath, 'utf8');
    const parsed = parseJsonlSnapshot(raw);
    return { ...parsed, mtimeMs: stat.mtimeMs, size: stat.size };
  };

  let snap = await readOnce();
  if (snap.lastLineBroken && retryDelayMs > 0) {
    await delayMs(retryDelayMs);
    snap = await readOnce();
  }
  return {
    ok: true,
    path: transcriptPath,
    records: snap.records,
    skippedLines: snap.skippedLines,
    mtimeMs: snap.mtimeMs,
    size: snap.size,
  };
}

async function readTailText(filePath, fileSize, maxBytes) {
  if (fileSize <= maxBytes) {
    return { text: await fsReadFile(filePath, 'utf8'), isPartial: false };
  }
  const startOffset = Math.max(0, fileSize - maxBytes);
  const length = fileSize - startOffset;
  const fh = await fsOpen(filePath, 'r');
  try {
    const buf = Buffer.allocUnsafe(length);
    const { bytesRead } = await fh.read(buf, 0, length, startOffset);
    let text = buf.subarray(0, bytesRead).toString('utf8');
    const firstNl = text.indexOf('\n');
    if (firstNl >= 0) {
      text = text.slice(firstNl + 1);
    }
    return { text, isPartial: true };
  } finally {
    await fh.close();
  }
}

function setRecentTurnsCache(key, value) {
  if (recentTurnsCache.has(key)) {
    recentTurnsCache.delete(key);
  }
  recentTurnsCache.set(key, value);
  if (recentTurnsCache.size > RECENT_TURNS_CACHE_MAX) {
    const oldest = recentTurnsCache.keys().next().value;
    if (oldest !== undefined) recentTurnsCache.delete(oldest);
  }
}

export async function readRecentTranscriptTurns(
  transcriptPath,
  { maxTailBytes = 256 * 1024, minCompletedTurns = 2, retryDelayMs = 150 } = {}
) {
  if (!transcriptPath || !existsSync(transcriptPath)) {
    return { ok: false, path: transcriptPath || '', turns: [], mtimeMs: 0, size: 0 };
  }
  let stat;
  try {
    stat = await fsStat(transcriptPath);
  } catch {
    return { ok: false, path: transcriptPath, turns: [], mtimeMs: 0, size: 0 };
  }

  const cached = recentTurnsCache.get(transcriptPath);
  if (cached && cached.size === stat.size && cached.mtimeMs === stat.mtimeMs && cached.maxTailBytes >= maxTailBytes) {
    return { ok: true, path: transcriptPath, turns: cached.turns, mtimeMs: stat.mtimeMs, size: stat.size };
  }

  const readChunkTurns = async (limitBytes) => {
    const { text, isPartial } = await readTailText(transcriptPath, stat.size, limitBytes);
    let parsed = parseJsonlSnapshot(text);
    if (parsed.lastLineBroken && retryDelayMs > 0) {
      await delayMs(retryDelayMs);
      const refreshedStat = await fsStat(transcriptPath);
      stat = refreshedStat;
      const retryRead = await readTailText(transcriptPath, stat.size, limitBytes);
      parsed = parseJsonlSnapshot(retryRead.text);
    }
    const turns = buildConversationTurns(parsed.records);
    return { turns, isPartial };
  };

  let result = await readChunkTurns(maxTailBytes);
  const completedCount = (list) => list.filter((t) => String(t.finalAssistant || t.assistant || '').trim().length > 0).length;
  if (result.isPartial && completedCount(result.turns) < minCompletedTurns && stat.size > maxTailBytes) {
    const widerBytes = Math.min(stat.size, Math.max(maxTailBytes * 4, 1024 * 1024));
    result = await readChunkTurns(widerBytes);
  }

  setRecentTurnsCache(transcriptPath, {
    size: stat.size,
    mtimeMs: stat.mtimeMs,
    maxTailBytes,
    turns: result.turns,
  });
  return { ok: true, path: transcriptPath, turns: result.turns, mtimeMs: stat.mtimeMs, size: stat.size };
}

export function buildConversationTurns(records) {
  const turns = [];
  let current = null;

  const pushCurrent = () => {
    if (!current) return;
    const hasBody = Boolean(current.user || current.assistantParts.length > 0);
    if (hasBody) {
      turns.push({
        index: turns.length + 1,
        createdAt: current.createdAt || '',
        user: current.user,
        assistant: current.assistantParts.join('\n\n').trim(),
        finalAssistant: current.assistantParts.length > 0 ? current.assistantParts[current.assistantParts.length - 1] : '',
        tools: [...current.tools],
      });
    }
    current = null;
  };

  for (const rec of records) {
    const type = String(rec?.type || '').toUpperCase();
    const source = String(rec?.source || '').toUpperCase();

    if (source === 'SYSTEM_SDK' || source === 'SYSTEM' || type === 'SYSTEM_MESSAGE') continue;

    if (type === 'USER_INPUT' || source === 'USER_EXPLICIT') {
      const userText = extractCleanUserText(rec.content || rec.text || '');
      if (!userText) continue;
      pushCurrent();
      current = {
        createdAt: String(rec.created_at || ''),
        user: userText,
        assistantParts: [],
        tools: [],
      };
      continue;
    }

    if (!current) {
      current = {
        createdAt: String(rec.created_at || ''),
        user: '',
        assistantParts: [],
        tools: [],
      };
    }

    const toolNames = extractToolNames(rec);
    for (const t of toolNames) {
      current.tools.push(t);
    }

    if (type === 'PLANNER_RESPONSE' || type === 'ASSISTANT_RESPONSE') {
      const body = extractAssistantText(rec);
      if (body) {
        current.assistantParts.push(body);
      }
    }
  }
  pushCurrent();
  return turns;
}

export function formatCleanMarkdown({
  conversationId = '',
  title = '',
  transcriptPath = '',
  turns = [],
  skippedLines = 0,
  exportedAt = new Date().toISOString(),
} = {}) {
  const lines = [];
  lines.push(`# ${title ? title.trim() : `对话记录 ${conversationId.slice(0, 8)}`}`);
  lines.push('');
  lines.push(`- 会话 ID: \`${conversationId || 'unknown'}\``);
  lines.push(`- 导出时间: ${exportedAt}`);
  lines.push(`- 有效轮次: ${turns.length}`);
  if (transcriptPath) {
    lines.push(`- 原始日志: \`${transcriptPath}\``);
  }
  if (skippedLines > 0) {
    lines.push(`- 完整性提示: 解析时跳过了 ${skippedLines} 行损坏或未落盘完整的日志记录，非完整归档`);
  }
  lines.push('');

  for (const turn of turns) {
    lines.push(`## 第 ${turn.index} 轮`);
    lines.push('');
    if (turn.user) {
      lines.push('### 用户');
      lines.push('');
      lines.push(turn.user);
      lines.push('');
    }
    if (turn.tools.length > 0) {
      const counts = new Map();
      for (const name of turn.tools) {
        counts.set(name, (counts.get(name) || 0) + 1);
      }
      const summary = Array.from(counts.entries())
        .map(([k, v]) => (v > 1 ? `${k} x${v}` : k))
        .join(', ');
      lines.push(`> 工具调用统计: ${summary}`);
      lines.push('');
    }
    if (turn.assistant) {
      lines.push('### 助手');
      lines.push('');
      lines.push(turn.assistant);
      lines.push('');
    }
  }

  return `${lines.join('\n').trim()}\n`;
}

function truncateMiddle(text, maxChars, headRatio = 0.6) {
  const s = String(text || '').trim();
  if (s.length <= maxChars) return s;
  const head = Math.max(80, Math.floor(maxChars * headRatio));
  const tail = Math.max(80, maxChars - head - 24);
  return `${s.slice(0, head)}\n...[已截断]...\n${s.slice(-tail)}`;
}

function isControlCommandTurn(turn) {
  if (!turn) return true;
  const user = String(turn.user || '').trim();
  const asst = String(turn.assistant || '').trim();
  return !asst && /^\/[a-z0-9_-]+(?:\s.*)?$/i.test(user);
}

export function buildContextSlice(turns, { maxTurns = 3, maxChars = 3500 } = {}) {
  if (!Array.isArray(turns) || turns.length === 0) return '';
  const substantive = turns.filter((t) => !isControlCommandTurn(t) && (t.assistant || t.user));
  const pool = substantive.length > 0 ? substantive : turns;
  const selected = pool.slice(-Math.max(1, maxTurns));
  const latest = selected[selected.length - 1];
  const earlier = selected.slice(0, -1);

  const latestBudget = earlier.length > 0 ? Math.max(1200, Math.floor(maxChars * 0.72)) : maxChars;
  const latestUserBudget = Math.min(500, Math.floor(latestBudget * 0.3));
  const latestAsstBudget = Math.max(400, latestBudget - latestUserBudget - 32);

  const latestChunk = [];
  if (latest?.user) latestChunk.push(`用户: ${truncateMiddle(latest.user, latestUserBudget)}`);
  const latestAsstText = latest?.finalAssistant || latest?.assistant || '';
  if (latestAsstText) latestChunk.push(`助手: ${truncateMiddle(latestAsstText, latestAsstBudget, 0.55)}`);
  const latestBlock = latestChunk.join('\n');

  if (earlier.length === 0 || maxChars - latestBlock.length < 180) {
    return latestBlock;
  }

  const perEarlier = Math.floor((maxChars - latestBlock.length - 40) / earlier.length);
  if (perEarlier < 120) {
    return latestBlock;
  }

  const parts = [];
  for (const turn of earlier) {
    const uBudget = Math.min(180, Math.floor(perEarlier * 0.38));
    const aBudget = Math.max(80, perEarlier - uBudget - 24);
    const chunk = [];
    if (turn.user) chunk.push(`用户: ${truncateMiddle(turn.user, uBudget)}`);
    const aText = turn.finalAssistant || turn.assistant || '';
    if (aText) chunk.push(`助手: ${truncateMiddle(aText, aBudget, 0.55)}`);
    if (chunk.length > 0) parts.push(chunk.join('\n'));
  }
  parts.push(latestBlock);
  return parts.join('\n\n---\n\n');
}

export function buildPredictContextSlice(turns, { maxChars = 2400 } = {}) {
  if (!Array.isArray(turns) || turns.length === 0) return '';
  const completed = turns.filter((t) => String(t?.finalAssistant || t?.assistant || '').trim().length > 0);
  if (completed.length === 0) {
    return buildContextSlice(turns, { maxTurns: 1, maxChars });
  }
  const latest = completed[completed.length - 1];
  const prev = completed.length >= 2 ? completed[completed.length - 2] : null;

  const sections = [];
  let remaining = maxChars;

  if (prev && maxChars >= 1200) {
    const prevParts = [];
    if (prev.user) prevParts.push(`用户: ${truncateMiddle(prev.user, 140)}`);
    const prevAsst = prev.finalAssistant || prev.assistant || '';
    if (prevAsst) prevParts.push(`助手结论: ${truncateMiddle(prevAsst, 220, 0.65)}`);
    if (prevParts.length > 0) {
      const prevBlock = `【上一轮简述】\n${prevParts.join('\n')}`;
      sections.push(prevBlock);
      remaining -= prevBlock.length + 2;
    }
  }

  const latestUserBudget = Math.min(480, Math.max(200, Math.floor(remaining * 0.25)));
  const latestUserBlock = latest.user ? `【最新一轮用户请求】\n${truncateMiddle(latest.user, latestUserBudget)}` : '';
  if (latestUserBlock) {
    sections.push(latestUserBlock);
    remaining -= latestUserBlock.length + 2;
  }

  const latestAsstRaw = String(latest.finalAssistant || latest.assistant || '').trim();
  const latestAsstBudget = Math.max(600, remaining - 32);
  if (latestAsstRaw) {
    sections.push(`【最新一轮助手最终回复】\n${truncateMiddle(latestAsstRaw, latestAsstBudget, 0.55)}`);
  }

  return sections.join('\n\n');
}

function formatHandoffTurnBlock(turn, { turnBudget, preferFinalAssistant = true }) {
  const header = `[第 ${turn.index} 轮]`;
  const userText = String(turn.user || '').trim();
  const asstFull = String(turn.assistant || '').trim();
  const asstFinal = String(turn.finalAssistant || '').trim();
  const bodyBudget = Math.max(120, turnBudget - header.length - 16);

  // 若用户原文与完整回复在轮次预算内可直接完整保留，绝不截断
  if (userText.length + asstFull.length <= bodyBudget) {
    const lines = [header];
    if (userText) lines.push(`用户: ${userText}`);
    if (asstFull) lines.push(`助手: ${asstFull}`);
    return lines.join('\n');
  }

  const asstSource = preferFinalAssistant && asstFinal && userText.length + asstFull.length > bodyBudget ? asstFinal : asstFull;
  if (userText.length + asstSource.length <= bodyBudget) {
    const lines = [header];
    if (userText) lines.push(`用户: ${userText}`);
    if (asstSource) lines.push(`助手: ${asstSource}`);
    return lines.join('\n');
  }

  let uLim = 0;
  let aLim = 0;
  if (userText && asstSource) {
    const minShare = Math.min(240, Math.floor(bodyBudget * 0.35));
    const proportionalUser = Math.round((bodyBudget * userText.length) / (userText.length + asstSource.length));
    uLim = Math.max(minShare, Math.min(userText.length, bodyBudget - minShare, proportionalUser));
    aLim = Math.max(120, bodyBudget - uLim - 8);
  } else if (userText) {
    uLim = bodyBudget;
  } else {
    aLim = bodyBudget;
  }

  const lines = [header];
  if (userText) lines.push(`用户: ${truncateMiddle(userText, uLim)}`);
  if (asstSource) lines.push(`助手: ${truncateMiddle(asstSource, aLim, 0.55)}`);
  return lines.join('\n');
}

export function buildHandoffInputSlice(turns, { maxChars = 11_000 } = {}) {
  if (!Array.isArray(turns) || turns.length === 0) return '';
  const substantive = turns.filter((t) => !isControlCommandTurn(t) && (t.assistant || t.user));
  const pool = substantive.length > 0 ? substantive : turns;
  const totalBudget = Math.max(1200, Number(maxChars) || 11_000);
  const picked = new Map();
  let remaining = totalBudget;

  const tryAdd = (turn, maxTurnBudget, preferFinalAssistant = true) => {
    if (!turn || picked.has(turn.index) || remaining < 200) return false;
    const budget = Math.min(remaining, Math.max(200, maxTurnBudget));
    const block = formatHandoffTurnBlock(turn, {
      turnBudget: budget,
      preferFinalAssistant,
    });
    if (block.length > remaining && picked.size > 0) return false;
    const finalBlock = block.length > remaining ? truncateMiddle(block, remaining, 0.45) : block;
    picked.set(turn.index, finalBlock);
    remaining = Math.max(0, remaining - finalBlock.length - 2);
    return true;
  };

  const n = pool.length;
  const fullBlockLen = (t) => {
    if (!t) return 0;
    const u = String(t.user || '').trim();
    const a = String(t.assistant || '').trim();
    return 16 + (u ? u.length + 5 : 0) + (a ? a.length + 5 : 0);
  };
  const latestFullLen = fullBlockLen(pool[n - 1]);
  const penFullLen = n >= 2 ? fullBlockLen(pool[n - 2]) : 0;

  // 若最近两轮合计未超可用预算，按实际长度完整保留
  const reserveForFirst = n >= 3 ? Math.min(1200, Math.floor(totalBudget * 0.14)) : 0;
  const recentPairCap = totalBudget - reserveForFirst;
  let latestMax;
  let penMax;
  if (latestFullLen + penFullLen + 2 <= recentPairCap) {
    latestMax = latestFullLen + 16;
    penMax = penFullLen + 16;
  } else if (n === 1) {
    latestMax = totalBudget;
    penMax = 0;
  } else {
    const share = latestFullLen / Math.max(1, latestFullLen + penFullLen);
    latestMax = Math.max(Math.floor(recentPairCap * 0.45), Math.min(latestFullLen + 16, Math.floor(recentPairCap * Math.max(0.5, share))));
    penMax = Math.max(200, recentPairCap - latestMax - 2);
  }

  tryAdd(pool[n - 1], latestMax, true);
  if (n >= 2) {
    tryAdd(pool[n - 2], penMax, true);
  }
  if (n >= 3) {
    tryAdd(pool[0], Math.max(1200, Math.floor(totalBudget * 0.18)), true);
  }
  for (let i = n - 3; i >= 1 && picked.size < 8 && remaining >= 420; i--) {
    tryAdd(pool[i], Math.min(remaining, 1500), true);
  }

  return Array.from(picked.entries())
    .sort((a, b) => a[0] - b[0])
    .map((entry) => entry[1])
    .join('\n\n');
}

export function formatHandoffMessage({
  summary = '',
  transcriptPath = '',
  handoffArchivePath = '',
  skippedLines = 0,
} = {}) {
  const parts = [String(summary || '').trim()];
  parts.push('');
  parts.push('---');
  parts.push('按需查阅原始记录，常规推进无需全量读取，仅在需要核对具体报错栈、命令输出或历史细节时读取：');
  if (transcriptPath) {
    parts.push(`- 原始完整会话日志: ${transcriptPath}`);
  }
  if (handoffArchivePath) {
    parts.push(`- 完整干净对话归档: ${handoffArchivePath}`);
  }
  if (skippedLines > 0) {
    parts.push(`- 注意: 导出时检测到 ${skippedLines} 行未落盘或损坏的原始日志行，核对最新细节请直接读取原始日志文件。`);
  }
  return `${parts.join('\n').trim()}\n`;
}
