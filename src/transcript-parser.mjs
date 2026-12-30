import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolveTranscriptCandidates } from './paths.mjs';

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
  const readOnce = () => {
    const stat = statSync(transcriptPath);
    const raw = readFileSync(transcriptPath, 'utf8');
    const parsed = parseJsonlSnapshot(raw);
    return { ...parsed, mtimeMs: stat.mtimeMs, size: stat.size };
  };

  let snap = readOnce();
  if (snap.lastLineBroken && retryDelayMs > 0) {
    await delayMs(retryDelayMs);
    snap = readOnce();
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

function truncateMiddle(text, maxChars) {
  const s = String(text || '').trim();
  if (s.length <= maxChars) return s;
  const head = Math.floor(maxChars * 0.65);
  const tail = Math.max(80, maxChars - head - 24);
  return `${s.slice(0, head)}\n...[已截断]...\n${s.slice(-tail)}`;
}

export function buildContextSlice(turns, { maxTurns = 3, maxChars = 3500 } = {}) {
  if (!Array.isArray(turns) || turns.length === 0) return '';
  const selected = turns.slice(-Math.max(1, maxTurns));
  const parts = [];
  for (const turn of selected) {
    const chunk = [];
    if (turn.user) chunk.push(`用户: ${truncateMiddle(turn.user, 600)}`);
    if (turn.assistant) chunk.push(`助手: ${truncateMiddle(turn.assistant, 1400)}`);
    parts.push(chunk.join('\n'));
  }
  return truncateMiddle(parts.join('\n\n---\n\n'), maxChars);
}

export function buildHandoffInputSlice(turns, { maxChars = 18_000 } = {}) {
  if (!Array.isArray(turns) || turns.length === 0) return '';
  const chosen = [];
  if (turns.length <= 8) {
    chosen.push(...turns);
  } else {
    chosen.push(turns[0], turns[1], ...turns.slice(-6));
  }
  const seen = new Set();
  const blocks = [];
  for (const turn of chosen) {
    if (seen.has(turn.index)) continue;
    seen.add(turn.index);
    const lines = [`[第 ${turn.index} 轮]`];
    if (turn.user) lines.push(`用户: ${truncateMiddle(turn.user, 1200)}`);
    if (turn.assistant) lines.push(`助手: ${truncateMiddle(turn.assistant, 2400)}`);
    blocks.push(lines.join('\n'));
  }
  return truncateMiddle(blocks.join('\n\n'), maxChars);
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
