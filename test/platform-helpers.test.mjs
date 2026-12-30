import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  atomicWriteFileSync,
  buildAgySpawnSpec,
  buildDarwinSaveDialogScript,
  buildWindowsBatchSpawnSpec,
  decodeBase64Utf8,
  encodePowerShellUtf16Base64,
  parseAgyCandidatesFromPathList,
  quoteWin32CmdArg,
  resolveAgyBinarySync,
  terminateProcessTree,
  withFileLockSync,
} from '../src/platform-helpers.mjs';
import { isSameFilePath, normalizePathKey, resolveDevToolsPortCandidates, resolveLeaseFilePath } from '../src/paths.mjs';

test('Windows 批处理参数与命令构造正确处理空格、括号与特殊字符', () => {
  assert.equal(quoteWin32CmdArg('simple'), 'simple');
  assert.equal(quoteWin32CmdArg('C:\\Program Files (x86)\\Agy\\agy.cmd'), '"C:\\Program Files (x86)\\Agy\\agy.cmd"');
  const spec = buildWindowsBatchSpawnSpec('C:\\Users\\张三\\AppData\\Roaming\\npm\\agy.cmd', ['--model', 'gemini-helium-low'], {
    ComSpec: 'C:\\Windows\\System32\\cmd.exe',
  });
  assert.equal(spec.command, 'C:\\Windows\\System32\\cmd.exe');
  assert.deepEqual(spec.args.slice(0, 3), ['/d', '/s', '/c']);
  assert.equal(spec.options.windowsVerbatimArguments, true);
  assert.equal(spec.options.windowsHide, true);
  assert.match(spec.args[3], /^"C:\\Users\\张三\\AppData\\Roaming\\npm\\agy\.cmd --model gemini-helium-low"$/);
});

test('Windows agy 解析优先 .exe 再回退 .cmd', () => {
  const ordered = parseAgyCandidatesFromPathList(
    'C:\\Users\\u\\AppData\\Roaming\\npm\\agy.cmd\r\nC:\\Users\\u\\.local\\bin\\agy.exe\r\n',
    'win32'
  );
  assert.equal(ordered[0], 'C:\\Users\\u\\.local\\bin\\agy.exe');

  const hitOfficialWin = resolveAgyBinarySync({
    env: { APPDATA: 'C:\\Users\\u\\AppData\\Roaming', LOCALAPPDATA: 'C:\\Users\\u\\AppData\\Local', PATH: '' },
    platform: 'win32',
    homeDir: 'C:\\Users\\u',
    existsFn: (p) => p.endsWith('Local\\agy\\bin\\agy.exe'),
  });
  assert.equal(hitOfficialWin.source, 'discovered');
  assert.equal(hitOfficialWin.isBatch, false);

  const hitCmd = resolveAgyBinarySync({
    env: { APPDATA: 'C:\\Users\\u\\AppData\\Roaming', LOCALAPPDATA: 'C:\\Users\\u\\AppData\\Local', PATH: '' },
    platform: 'win32',
    homeDir: 'C:\\Users\\u',
    existsFn: (p) => p.endsWith('npm\\agy.cmd'),
  });
  assert.equal(hitCmd.isBatch, true);
  const spec = buildAgySpawnSpec(['--version'], { platform: 'win32', binary: hitCmd, env: { ComSpec: 'cmd.exe' } });
  assert.equal(spec.command, 'cmd.exe');
  assert.equal(spec.options.windowsHide, true);
});

test('PowerShell Base64 UTF-8 编解码支持中文路径无乱码', () => {
  const chinesePath = 'C:\\Users\\张伟\\Desktop\\导出记录-测试.md';
  const encoded = Buffer.from(chinesePath, 'utf8').toString('base64');
  assert.equal(decodeBase64Utf8(encoded), chinesePath);
  const psEncoded = encodePowerShellUtf16Base64('Write-Output "OK"');
  const decodedPs = Buffer.from(psEncoded, 'base64').toString('utf16le');
  assert.match(decodedPs, /OutputEncoding = \[System\.Text\.Encoding\]::UTF8/);
});

test('Windows DevToolsActivePort 与 lease 路径大小写规范化', () => {
  const cands = resolveDevToolsPortCandidates(
    { APPDATA: 'C:\\Users\\A\\AppData\\Roaming', LOCALAPPDATA: 'C:\\Users\\A\\AppData\\Local' },
    'win32',
    'C:\\Users\\A'
  );
  assert.ok(cands.some((p) => p.includes('AppData') && p.endsWith('DevToolsActivePort')));
  assert.equal(normalizePathKey('C:/Users/Test/Dir/', 'win32'), 'c:\\users\\test\\dir');
  const l1 = resolveLeaseFilePath({ AGY_CP_DATA_DIR: '/tmp/AgyCase' }, '/tmp', 'win32');
  const l2 = resolveLeaseFilePath({ AGY_CP_DATA_DIR: '/tmp/agycase' }, '/tmp', 'win32');
  assert.equal(isSameFilePath(l1, l2, 'win32'), true);
});

test('原子写与文件锁事务正常落盘并清理锁文件', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-plat-'));
  try {
    const file = join(dir, 'data.json');
    const lock = join(dir, 'data.lock');
    withFileLockSync(lock, () => {
      atomicWriteFileSync(file, '{"ok":true}', 'utf8');
    });
    assert.equal(readFileSync(file, 'utf8'), '{"ok":true}');
    assert.equal(existsSync(lock), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Windows 进程树终止在根进程存活时优先执行 taskkill', async () => {
  const events = [];
  let onExitCb = null;
  const fakeChild = {
    pid: 43210,
    exitCode: null,
    signalCode: null,
    stdin: { end: () => events.push('stdin_end') },
    once(ev, cb) {
      if (ev === 'exit') onExitCb = cb;
    },
    removeListener(ev, cb) {
      if (ev === 'exit' && onExitCb === cb) onExitCb = null;
    },
    kill() {
      events.push('child_kill');
    },
  };

  await terminateProcessTree(fakeChild, {
    platform: 'win32',
    graceMs: 30,
    taskkillFn: async (pid) => {
      events.push(`taskkill:${pid}`);
      fakeChild.exitCode = 1;
      onExitCb?.();
      return true;
    },
  });

  assert.deepEqual(events, ['stdin_end', 'taskkill:43210']);
});

test('macOS 保存对话框 AppleScript 使用 alias 转换并在目录异常时安全回退', () => {
  const script = buildDarwinSaveDialogScript('chat:1/2.md', '/Users/test/.gemini/exports');
  assert.match(script, /POSIX file "\/Users\/test\/\.gemini\/exports" as alias/);
  assert.match(script, /default name "chat-1-2\.md"/);
  assert.match(script, /if loc is not missing value then/);
  assert.match(script, /on error number -128/);
});
