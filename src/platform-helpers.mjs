import { execFile, spawn } from 'node:child_process';
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, win32 as win32Path } from 'node:path';

const WIN_RETRYABLE_FS_CODES = new Set(['EPERM', 'EBUSY', 'EACCES']);

export function sleepSyncMs(ms) {
  const delay = Math.max(1, Number(ms) || 10);
  try {
    const sab = new SharedArrayBuffer(4);
    const view = new Int32Array(sab);
    Atomics.wait(view, 0, 0, delay);
  } catch {
    const end = Date.now() + delay;
    while (Date.now() < end) {
      // 同步退避兜底
    }
  }
}

export function isWinRetryableFsError(err, platform = process.platform) {
  return platform === 'win32' && WIN_RETRYABLE_FS_CODES.has(err?.code);
}

export function isPidAlive(pid) {
  const num = Number(pid);
  if (!Number.isInteger(num) || num <= 0) return false;
  try {
    process.kill(num, 0);
    return true;
  } catch (err) {
    return err?.code === 'EPERM';
  }
}

export function ensureDirSync(dirPath) {
  if (!dirPath) return;
  mkdirSync(dirPath, { recursive: true });
}

export function renameFileWithRetrySync(
  srcPath,
  destPath,
  { retries = 7, baseDelayMs = 25, platform = process.platform } = {}
) {
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      renameSync(srcPath, destPath);
      return;
    } catch (err) {
      lastErr = err;
      if (!isWinRetryableFsError(err, platform) || attempt === retries) {
        throw err;
      }
      sleepSyncMs(baseDelayMs * (attempt + 1));
    }
  }
  throw lastErr;
}

export function atomicWriteFileSync(filePath, content, encoding = 'utf8', { platform = process.platform } = {}) {
  ensureDirSync(dirname(filePath));
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  try {
    writeFileSync(tmpPath, content, encoding);
    renameFileWithRetrySync(tmpPath, filePath, { platform });
  } catch (err) {
    try {
      if (existsSync(tmpPath)) unlinkSync(tmpPath);
    } catch {
      // 忽略临时文件清理异常
    }
    throw err;
  }
}

export function withFileLockSync(
  lockPath,
  fn,
  { timeoutMs = 2500, staleMs = 15_000, retryDelayMs = 20, ownerId = `${process.pid}-${Math.random().toString(36).slice(2, 8)}` } = {}
) {
  ensureDirSync(dirname(lockPath));
  const deadline = Date.now() + Math.max(100, timeoutMs);
  let acquired = false;

  while (Date.now() <= deadline) {
    let fd = -1;
    try {
      fd = openSync(lockPath, 'wx', 0o600);
      writeFileSync(fd, JSON.stringify({ pid: process.pid, ownerId, createdAtMs: Date.now() }), 'utf8');
      acquired = true;
      break;
    } catch (err) {
      if (err?.code !== 'EEXIST') throw err;
      try {
        const raw = readFileSync(lockPath, 'utf8');
        const parsed = JSON.parse(raw);
        const age = Date.now() - Number(parsed?.createdAtMs || 0);
        if (!isPidAlive(parsed?.pid) || age >= staleMs) {
          unlinkSync(lockPath);
          continue;
        }
      } catch {
        try {
          unlinkSync(lockPath);
          continue;
        } catch {
          // 忽略并发清理竞争
        }
      }
      sleepSyncMs(retryDelayMs);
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

  if (!acquired) {
    throw new Error(`Acquire lock timeout: ${lockPath}`);
  }

  try {
    return fn();
  } finally {
    try {
      const cur = JSON.parse(readFileSync(lockPath, 'utf8'));
      if (cur?.ownerId === ownerId) {
        unlinkSync(lockPath);
      }
    } catch {
      // 忽略锁清理异常
    }
  }
}

export function quoteWin32CmdArg(arg) {
  const s = String(arg ?? '');
  if (!s) return '""';
  const escaped = s.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1');
  if (/[\s"&|<>^()%!]/.test(s)) {
    return `"${escaped}"`;
  }
  return escaped;
}

export function buildWindowsBatchSpawnSpec(batchPath, args = [], env = process.env) {
  const comspec = String(env?.ComSpec || env?.COMSPEC || 'cmd.exe').trim() || 'cmd.exe';
  const quotedCmd = quoteWin32CmdArg(batchPath);
  const quotedArgs = args.map((a) => quoteWin32CmdArg(a)).join(' ');
  const inner = quotedArgs ? `${quotedCmd} ${quotedArgs}` : quotedCmd;
  return {
    command: comspec,
    args: ['/d', '/s', '/c', `"${inner}"`],
    options: {
      windowsVerbatimArguments: true,
      windowsHide: true,
    },
  };
}

export function resolveWindowsPowerShell(env = process.env, platform = process.platform) {
  const sysRoot = String(env?.SystemRoot || env?.WINDIR || 'C:\\Windows').trim();
  const full = win32Path.join(sysRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  if (platform === 'win32' && existsSync(full)) return full;
  return 'powershell.exe';
}

export function encodePowerShellUtf16Base64(script) {
  const prefix =
    '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; $OutputEncoding = [System.Text.Encoding]::UTF8;\n';
  return Buffer.from(`${prefix}${String(script || '')}`, 'utf16le').toString('base64');
}

export function decodeBase64Utf8(raw) {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  return Buffer.from(clean, 'base64').toString('utf8');
}

export function runWindowsPowerShell(
  script,
  { env = process.env, timeout = 30_000, sta = false, windowStyleHidden = true } = {}
) {
  const exe = resolveWindowsPowerShell(env);
  const args = ['-NoProfile', '-NonInteractive'];
  if (sta) args.push('-STA');
  if (windowStyleHidden) args.push('-WindowStyle', 'Hidden');
  args.push('-EncodedCommand', encodePowerShellUtf16Base64(script));

  return new Promise((resolve) => {
    try {
      execFile(
        exe,
        args,
        {
          timeout,
          windowsHide: true,
          env,
          encoding: 'utf8',
          maxBuffer: 4 * 1024 * 1024,
        },
        (err, stdout, stderr) => {
          resolve({
            ok: !err,
            stdout: String(stdout || '').trim(),
            stderr: String(stderr || '').trim(),
            error: err ? err.message : '',
          });
        }
      );
    } catch (err) {
      resolve({ ok: false, stdout: '', stderr: '', error: err?.message || 'PowerShell exec failed' });
    }
  });
}

export function spawnDetachedPowerShell(script, { env = process.env, windowStyleHidden = true } = {}) {
  const exe = resolveWindowsPowerShell(env);
  const args = ['-NoProfile', '-NonInteractive'];
  if (windowStyleHidden) args.push('-WindowStyle', 'Hidden');
  args.push('-EncodedCommand', encodePowerShellUtf16Base64(script));
  const child = spawn(exe, args, {
    detached: true,
    windowsHide: true,
    stdio: 'ignore',
    env,
  });
  child.unref();
  return child;
}

export function parseAgyCandidatesFromPathList(rawLines, platform = process.platform) {
  const lines = String(rawLines || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (platform !== 'win32') return lines;
  const exes = lines.filter((p) => /\.exe$/i.test(p));
  const cmds = lines.filter((p) => /\.(?:cmd|bat)$/i.test(p));
  const rest = lines.filter((p) => !/\.(?:exe|cmd|bat)$/i.test(p));
  return [...exes, ...cmds, ...rest];
}

export function resolveAgyBinarySync({ env = process.env, platform = process.platform, homeDir = homedir(), existsFn = existsSync } = {}) {
  const explicit = String(env?.AGY_BIN || '').trim();
  if (explicit) {
    return {
      path: explicit,
      isBatch: platform === 'win32' && /\.(?:cmd|bat)$/i.test(explicit),
      source: 'env',
    };
  }

  const candidates = [];
  if (platform === 'win32') {
    const localAppData = String(env?.LOCALAPPDATA || '').trim() || win32Path.join(homeDir, 'AppData', 'Local');
    const appData = String(env?.APPDATA || '').trim() || win32Path.join(homeDir, 'AppData', 'Roaming');
    const pathDirs = String(env?.PATH || env?.Path || '')
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean);

    for (const dir of pathDirs) {
      candidates.push(win32Path.join(dir, 'agy.exe'));
    }
    candidates.push(
      win32Path.join(localAppData, 'agy', 'bin', 'agy.exe'),
      win32Path.join(homeDir, '.local', 'bin', 'agy.exe'),
      win32Path.join(localAppData, 'Programs', 'antigravity', 'agy.exe'),
      win32Path.join(localAppData, 'Antigravity', 'agy.exe')
    );
    for (const dir of pathDirs) {
      candidates.push(win32Path.join(dir, 'agy.cmd'));
      candidates.push(win32Path.join(dir, 'agy.bat'));
    }
    candidates.push(
      win32Path.join(appData, 'npm', 'agy.cmd'),
      win32Path.join(homeDir, '.local', 'bin', 'agy.cmd')
    );
  } else {
    const pathDirs = String(env?.PATH || '')
      .split(':')
      .map((d) => d.trim())
      .filter(Boolean);
    for (const dir of pathDirs) {
      candidates.push(join(dir, 'agy'));
    }
    candidates.push(
      join(homeDir, '.local', 'bin', 'agy'),
      '/opt/homebrew/bin/agy',
      '/usr/local/bin/agy',
      '/usr/bin/agy'
    );
  }

  for (const candidate of candidates) {
    try {
      if (existsFn(candidate)) {
        return {
          path: candidate,
          isBatch: platform === 'win32' && /\.(?:cmd|bat)$/i.test(candidate),
          source: 'discovered',
        };
      }
    } catch {
      // 忽略探测异常
    }
  }

  return {
    path: platform === 'win32' ? 'agy.exe' : 'agy',
    isBatch: false,
    source: 'fallback',
  };
}

export function buildAgySpawnSpec(args = [], { env = process.env, platform = process.platform, binary = null } = {}) {
  const resolved = binary || resolveAgyBinarySync({ env, platform });
  if (platform === 'win32' && resolved.isBatch) {
    return buildWindowsBatchSpawnSpec(resolved.path, args, env);
  }
  return {
    command: resolved.path,
    args,
    options: {
      windowsHide: true,
    },
  };
}

export async function terminateProcessTree(
  child,
  { platform = process.platform, graceMs = 1200, taskkillFn = null } = {}
) {
  if (!child || !child.pid) return;
  const pid = child.pid;
  const waitForExit = (ms) =>
    new Promise((resolve) => {
      if (child.exitCode !== null || child.signalCode !== null) {
        resolve(true);
        return;
      }
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        child.removeListener('exit', onExit);
        resolve(false);
      }, ms);
      timer.unref?.();
      const onExit = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(true);
      };
      child.once('exit', onExit);
    });

  try {
    child.stdin?.end();
  } catch {
    // 忽略 stdin 关闭异常
  }

  if (await waitForExit(graceMs)) return;

  if (platform === 'win32') {
    const runTaskkill =
      taskkillFn ||
      ((targetPid) =>
        new Promise((resolve) => {
          execFile(
            'taskkill',
            ['/PID', String(targetPid), '/T', '/F'],
            { windowsHide: true, timeout: 4000 },
            (err) => resolve(!err)
          );
        }));
    const killedTree = await runTaskkill(pid);
    if (killedTree && (await waitForExit(1500))) return;
    try {
      child.kill();
    } catch {
      // 忽略兜底终止异常
    }
    await waitForExit(800);
    return;
  }

  try {
    process.kill(-pid, 'SIGTERM');
  } catch {
    try {
      child.kill('SIGTERM');
    } catch {
      // 忽略异常
    }
  }
  if (await waitForExit(1500)) return;
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    try {
      child.kill('SIGKILL');
    } catch {
      // 忽略异常
    }
  }
  await waitForExit(800);
}

export function buildDarwinSaveDialogScript(defaultName = 'conversation.md', initialDir = '') {
  const safeName = String(defaultName || 'conversation.md').replace(/[\\/:*?"<>|]+/g, '-');
  const escapedName = safeName.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const cleanDir = String(initialDir || '').trim();
  const escapedDir = cleanDir.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const lines = ['try', 'set loc to missing value'];
  if (escapedDir) {
    lines.push('try', `set loc to (POSIX file "${escapedDir}" as alias)`, 'end try');
  }
  lines.push(
    'if loc is not missing value then',
    `set f to choose file name with prompt "导出干净 Markdown" default name "${escapedName}" default location loc`,
    'else',
    `set f to choose file name with prompt "导出干净 Markdown" default name "${escapedName}"`,
    'end if',
    'POSIX path of f',
    'on error number -128',
    '"__CANCELLED__"',
    'end try'
  );
  return lines.join('\n');
}

export async function pickSaveMarkdownPath({
  defaultName = 'conversation.md',
  initialDir = '',
  platform = process.platform,
} = {}) {
  const safeName = String(defaultName || 'conversation.md').replace(/[\\/:*?"<>|]+/g, '-');
  const cleanInitialDir = String(initialDir || '').trim();
  if (cleanInitialDir) {
    try {
      ensureDirSync(cleanInitialDir);
    } catch {
      // 忽略目录预建失败，交由对话框回退默认位置
    }
  }

  if (platform === 'darwin') {
    const script = buildDarwinSaveDialogScript(safeName, cleanInitialDir);
    return new Promise((resolve) => {
      execFile('osascript', ['-e', script], { timeout: 120_000, encoding: 'utf8' }, (err, stdout, stderr) => {
        if (err) {
          resolve({ status: 'error', path: '', error: String(stderr || err.message || '保存对话框失败').trim() });
          return;
        }
        const out = String(stdout || '').trim();
        if (out === '__CANCELLED__' || !out) {
          resolve({ status: 'cancelled', path: '' });
          return;
        }
        resolve({ status: 'picked', path: out });
      });
    });
  }

  if (platform === 'win32') {
    const escapedName = safeName.replace(/'/g, "''");
    const escapedDir = String(initialDir || '').replace(/'/g, "''");
    const ps = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$owner = New-Object System.Windows.Forms.Form
$owner.TopMost = $true
$owner.ShowInTaskbar = $false
$owner.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
$owner.Location = New-Object System.Drawing.Point(-32000, -32000)
$owner.Size = New-Object System.Drawing.Size(1, 1)
$owner.Opacity = 0
$d = New-Object System.Windows.Forms.SaveFileDialog
$d.Title = 'Export Clean Markdown'
$d.Filter = 'Markdown Files|*.md|All Files|*.*'
$d.DefaultExt = 'md'
$d.AddExtension = $true
$d.FileName = '${escapedName}'
$d.RestoreDirectory = $true
${escapedDir ? `if (Test-Path '${escapedDir}') { $d.InitialDirectory = '${escapedDir}' }` : ''}
try {
  $owner.Show()
  $owner.Activate()
  $result = $d.ShowDialog($owner)
  if ($result -eq [System.Windows.Forms.DialogResult]::OK) {
    $b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($d.FileName))
    Write-Output ('OK:' + $b64)
  } else {
    Write-Output 'CANCELLED'
  }
} finally {
  $d.Dispose()
  $owner.Close()
  $owner.Dispose()
}
`;
    const res = await runWindowsPowerShell(ps, { timeout: 120_000, sta: true });
    if (!res.ok) {
      return { status: 'error', path: '', error: res.stderr || res.error || 'Windows 保存对话框失败' };
    }
    const line = String(res.stdout || '').trim();
    if (line === 'CANCELLED') return { status: 'cancelled', path: '' };
    if (line.startsWith('OK:')) {
      return { status: 'picked', path: decodeBase64Utf8(line.slice(3)) };
    }
    return { status: 'error', path: '', error: res.stderr || '未返回有效保存路径' };
  }

  return { status: 'unavailable', path: '' };
}

export function spawnChecked(command, args, options = {}) {
  return spawn(command, args, {
    windowsHide: true,
    ...options,
  });
}
