import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import test from 'node:test';
import { PLUGIN_ROOT } from '../src/paths.mjs';

const HOOK_SCRIPT = join(PLUGIN_ROOT, 'scripts', 'hook-runner.mjs');

test('内部子进程触发 PreToolUse 时 hook-runner 物理拒绝所有工具', () => {
  const out = execFileSync(process.execPath, [HOOK_SCRIPT], {
    input: JSON.stringify({
      conversationId: '11111111-1111-1111-1111-111111111111',
      hookEventName: 'PreToolUse',
      toolCall: { name: 'read_file' },
    }),
    env: { ...process.env, AGY_COMPOSER_PLUS_INTERNAL: '1' },
    encoding: 'utf8',
    timeout: 4000,
  });
  const parsed = JSON.parse(out);
  assert.equal(parsed.decision, 'deny');
});

test('内部子进程触发 Stop 时 hook-runner 直接短路返回空对象', () => {
  const out = execFileSync(process.execPath, [HOOK_SCRIPT], {
    input: JSON.stringify({
      conversationId: '11111111-1111-1111-1111-111111111111',
      hookEventName: 'Stop',
      terminationReason: 'NO_TOOL_CALL',
    }),
    env: { ...process.env, AGY_COMPOSER_PLUS_INTERNAL: '1' },
    encoding: 'utf8',
    timeout: 4000,
  });
  assert.deepEqual(JSON.parse(out), {});
});
