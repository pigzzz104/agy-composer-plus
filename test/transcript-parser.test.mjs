import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  buildContextSlice,
  buildConversationTurns,
  extractCleanUserText,
  formatCleanMarkdown,
  formatHandoffMessage,
  readTranscriptRecords,
} from '../src/transcript-parser.mjs';

test('剥离 USER_REQUEST 与 ADDITIONAL_METADATA 系统包装', () => {
  const raw = '<USER_REQUEST>\n请帮我检查导出模块\n</USER_REQUEST>\n<ADDITIONAL_METADATA>\ntime: 2026\n</ADDITIONAL_METADATA>';
  assert.equal(extractCleanUserText(raw), '请帮我检查导出模块');
});

test('解析 JSONL 并跳过损坏末行时记录 skippedLines 且不标记为完整归档', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-tp-'));
  try {
    const fp = join(dir, 'transcript.jsonl');
    const lines = [
      JSON.stringify({ source: 'USER_EXPLICIT', type: 'USER_INPUT', content: '<USER_REQUEST>\n第一轮提问\n</USER_REQUEST>' }),
      JSON.stringify({ source: 'SYSTEM_SDK', type: 'SYSTEM_MESSAGE', content: 'hidden system' }),
      JSON.stringify({ source: 'MODEL', type: 'GENERIC', content: 'Created At: tool raw stdout noise' }),
      JSON.stringify({ source: 'MODEL', type: 'PLANNER_RESPONSE', content: '第一轮结论', tool_calls: [{ name: 'read_file' }] }),
      '{"broken_trailing_line": true',
    ];
    writeFileSync(fp, lines.join('\n'), 'utf8');

    const snap = await readTranscriptRecords(fp, { retryDelayMs: 10 });
    assert.equal(snap.ok, true);
    assert.equal(snap.skippedLines, 1);

    const turns = buildConversationTurns(snap.records);
    assert.equal(turns.length, 1);
    assert.equal(turns[0].user, '第一轮提问');
    assert.equal(turns[0].assistant, '第一轮结论');
    assert.deepEqual(turns[0].tools, ['read_file']);

    const md = formatCleanMarkdown({
      conversationId: '11111111-2222-3333-4444-555555555555',
      title: '测试会话',
      transcriptPath: fp,
      turns,
      skippedLines: snap.skippedLines,
    });
    assert.match(md, /跳过了 1 行/);
    assert.doesNotMatch(md, /hidden system/);
    assert.doesNotMatch(md, /tool raw stdout noise/);

    const slice = buildContextSlice(turns);
    assert.match(slice, /第一轮提问/);
    assert.match(slice, /第一轮结论/);

    const handoff = formatHandoffMessage({
      summary: '## 当前目标\n完成测试',
      transcriptPath: fp,
      handoffArchivePath: join(dir, 'handoff.md'),
      skippedLines: snap.skippedLines,
    });
    assert.match(handoff, /原始完整会话日志:/);
    assert.match(handoff, /完整干净对话归档:/);
    assert.match(handoff, /1 行/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
