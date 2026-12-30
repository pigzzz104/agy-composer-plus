import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  buildSanitizedRelaunchEnv,
  detectLinuxDesktopLaunchers,
  detectMacLaunchers,
  ensureIdeArgvIfDirExists,
  hasActiveRemoteDebugFlag,
  inspectLauncherStatus,
  installCompatibleLauncher,
  invalidateLauncherCache,
  isAntigravityWinExePath,
  OWN_LINUX_DESKTOP_NAME,
  OWN_LINUX_MARKER,
  OWN_MAC_PLIST_MARKER,
  OWN_MAC_WRAPPER_NAME,
  OWN_WIN_SHORTCUT_MARKER,
  OWN_WIN_SHORTCUT_NAME,
  parseWindowsShortcutScanJson,
  uninstallOwnLauncher,
} from '../src/launcher.mjs';

const emptyDiscover = async () => ({ ports: [], livePorts: [], foundPortFiles: [], targets: [] });

test('Windows 参数与路径检测工具函数正确识别调试标志并清洗重启环境变量', () => {
  assert.equal(isAntigravityWinExePath('C:\\Users\\u\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe'), true);
  assert.equal(isAntigravityWinExePath('C:\\Program Files\\Antigravity IDE\\Antigravity IDE.exe'), true);
  assert.equal(isAntigravityWinExePath('C:\\Windows\\notepad.exe'), false);

  assert.equal(hasActiveRemoteDebugFlag('--remote-debugging-port=0'), true);
  assert.equal(hasActiveRemoteDebugFlag('--foo --remote-debugging-port 9222'), true);
  assert.equal(hasActiveRemoteDebugFlag('-- --remote-debugging-port=0'), false);
  assert.equal(hasActiveRemoteDebugFlag('--remote-debugging-port=99999'), false);

  const cleaned = buildSanitizedRelaunchEnv({
    PATH: '/usr/bin',
    AGY_CP_SUPERVISED: '1',
    AGY_COMPOSER_PLUS_INTERNAL: '1',
    AGY_GWT_DEBUG: '1',
    ANTIGRAVITY_DEVTOOLS_PORT: '9222',
    NODE_OPTIONS: '--max-old-space-size=512',
    HOME: '/Users/demo',
  });
  assert.equal(cleaned.PATH, '/usr/bin');
  assert.equal(cleaned.HOME, '/Users/demo');
  assert.equal(cleaned.AGY_CP_SUPERVISED, undefined);
  assert.equal(cleaned.AGY_COMPOSER_PLUS_INTERNAL, undefined);
  assert.equal(cleaned.AGY_GWT_DEBUG, undefined);
  assert.equal(cleaned.NODE_OPTIONS, undefined);
});

test('macOS 下检测并复用皮肤插件与监控插件启动器，且无外部启动器时生成并精准卸载自身启动器', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-mac-launcher-'));
  try {
    const fakeHostApp = join(dir, 'Host', 'Antigravity.app');
    mkdirSync(join(fakeHostApp, 'Contents', 'MacOS'), { recursive: true });
    writeFileSync(join(fakeHostApp, 'Contents', 'MacOS', 'Antigravity'), '#!/bin/sh\n', 'utf8');
    const hostAppOverride = {
      found: true,
      kind: 'desktop',
      appBundlePath: fakeHostApp,
      executablePath: join(fakeHostApp, 'Contents', 'MacOS', 'Antigravity'),
    };

    const gwtApp = join(dir, 'Applications', 'Antigravity (Glass Theme).app');
    mkdirSync(join(gwtApp, 'Contents', 'MacOS'), { recursive: true });
    writeFileSync(
      join(gwtApp, 'Contents', 'Info.plist'),
      '<plist><dict><key>com.antigravity.glassWallpaperTheme.managedLauncher</key><true/></dict></plist>',
      'utf8'
    );
    writeFileSync(join(gwtApp, 'Contents', 'MacOS', 'launcher'), '#!/bin/sh\nopen -a Antigravity --args --remote-debugging-port=0\n', 'utf8');

    const reuseRes = await installCompatibleLauncher({
      platform: 'darwin',
      homeDir: dir,
      discoverFn: emptyDiscover,
      hostAppOverride,
    });
    assert.equal(reuseRes.ok, true);
    assert.equal(reuseRes.reused, true);
    assert.equal(reuseRes.launcher.provider, 'glass-wallpaper-theme');
    assert.equal(existsSync(join(dir, 'Applications', OWN_MAC_WRAPPER_NAME)), false);

    const forceRes = await installCompatibleLauncher({
      forceOwn: true,
      platform: 'darwin',
      homeDir: dir,
      discoverFn: emptyDiscover,
      hostAppOverride,
    });
    assert.equal(forceRes.ok, true);
    assert.equal(forceRes.reused, false);
    const ownPath = join(dir, 'Applications', OWN_MAC_WRAPPER_NAME);
    assert.equal(existsSync(ownPath), true);
    const plist = readFileSync(join(ownPath, 'Contents', 'Info.plist'), 'utf8');
    assert.ok(plist.includes(OWN_MAC_PLIST_MARKER));

    const detected = detectMacLaunchers(dir);
    assert.equal(detected.length, 2);
    assert.equal(detected[0].provider, 'glass-wallpaper-theme');
    assert.equal(detected[1].provider, 'agy-composer-plus');

    const unRes = await uninstallOwnLauncher({
      platform: 'darwin',
      homeDir: dir,
      discoverFn: emptyDiscover,
    });
    assert.equal(unRes.ok, true);
    assert.equal(unRes.removed.length, 1);
    assert.equal(existsSync(ownPath), false);
    assert.equal(existsSync(gwtApp), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('macOS 启动器写入前拒绝符号链接路径', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-symlink-'));
  try {
    mkdirSync(join(dir, 'Applications'), { recursive: true });
    const target = join(dir, 'real-target');
    mkdirSync(target, { recursive: true });
    symlinkSync(target, join(dir, 'Applications', OWN_MAC_WRAPPER_NAME));

    await assert.rejects(
      () =>
        installCompatibleLauncher({
          forceOwn: true,
          platform: 'darwin',
          homeDir: dir,
          discoverFn: emptyDiscover,
          hostAppOverride: {
            found: true,
            kind: 'desktop',
            appBundlePath: '/Applications/Antigravity.app',
            executablePath: '/Applications/Antigravity.app/Contents/MacOS/Antigravity',
          },
        }),
      /符号链接/
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Linux 下安装与卸载受管 .desktop 文件，且 IDE argv.json 安全追加端口配置', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-linux-'));
  try {
    const env = { XDG_DATA_HOME: join(dir, 'xdg') };
    const ideDir = join(dir, '.antigravity-ide');
    mkdirSync(ideDir, { recursive: true });
    writeFileSync(join(ideDir, 'argv.json'), '{\n  "enable-crash-reporter": false // comment\n}\n', 'utf8');

    const res = await installCompatibleLauncher({
      platform: 'linux',
      homeDir: dir,
      env,
      discoverFn: emptyDiscover,
      hostAppOverride: { found: true, kind: 'desktop', appBundlePath: '', executablePath: '/usr/bin/antigravity' },
    });
    assert.equal(res.ok, true);
    assert.equal(res.reused, false);
    const desktopPath = join(dir, 'xdg', 'applications', OWN_LINUX_DESKTOP_NAME);
    assert.equal(existsSync(desktopPath), true);
    const content = readFileSync(desktopPath, 'utf8');
    assert.ok(content.includes(OWN_LINUX_MARKER));
    assert.ok(content.includes('--remote-debugging-port=0'));

    const argvAfter = readFileSync(join(ideDir, 'argv.json'), 'utf8');
    assert.match(argvAfter, /"remote-debugging-port": "0"/);
    assert.equal(ensureIdeArgvIfDirExists(dir, env, 'linux').alreadyConfigured, true);

    const detected = detectLinuxDesktopLaunchers(dir, env);
    assert.equal(detected.length, 1);
    assert.equal(detected[0].provider, 'agy-composer-plus');

    const unRes = await uninstallOwnLauncher({ platform: 'linux', homeDir: dir, env, discoverFn: emptyDiscover });
    assert.equal(unRes.ok, true);
    assert.equal(existsSync(desktopPath), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Windows 快捷方式扫描解析互认皮肤与监控启动器，并支持创建与精准卸载自身快捷方式', async () => {
  invalidateLauncherCache();
  const scanJson = JSON.stringify([
    {
      name: 'Antigravity (Glass Theme).lnk',
      path: 'C:\\Users\\demo\\Desktop\\Antigravity (Glass Theme).lnk',
      targetPath: 'C:\\Users\\demo\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe',
      args: '--remote-debugging-port=0',
      description: 'Glass Wallpaper Theme Launcher',
    },
    {
      name: OWN_WIN_SHORTCUT_NAME,
      path: `C:\\Users\\demo\\Desktop\\${OWN_WIN_SHORTCUT_NAME}`,
      targetPath: 'C:\\Users\\demo\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe',
      args: '--remote-debugging-port=0',
      description: OWN_WIN_SHORTCUT_MARKER,
    },
  ]);

  const parsed = parseWindowsShortcutScanJson(scanJson);
  assert.equal(parsed.launchers.length, 2);
  assert.equal(parsed.launchers[0].provider, 'glass-wallpaper-theme');
  assert.equal(parsed.launchers[0].kind, 'external');
  assert.equal(parsed.launchers[1].provider, 'agy-composer-plus');
  assert.equal(parsed.launchers[1].kind, 'own');

  const status = await inspectLauncherStatus({
    platform: 'win32',
    discoverFn: emptyDiscover,
    hostAppOverride: {
      found: true,
      kind: 'desktop',
      appBundlePath: '',
      executablePath: 'C:\\Users\\demo\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe',
    },
    runPsFn: async () => ({ ok: true, stdout: scanJson, stderr: '' }),
    forceRefresh: true,
  });
  assert.equal(status.hasExternalLauncher, true);
  assert.equal(status.hasOwnLauncher, true);
  assert.equal(status.preferredLauncher.provider, 'glass-wallpaper-theme');

  const psCalls = [];
  const createdRes = await installCompatibleLauncher({
    forceOwn: true,
    platform: 'win32',
    discoverFn: emptyDiscover,
    hostAppOverride: {
      found: true,
      kind: 'desktop',
      appBundlePath: '',
      executablePath: 'C:\\Users\\demo\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe',
    },
    skipWinExeExistsCheck: true,
    runPsFn: async (_ps, opts) => {
      psCalls.push(opts?.env || {});
      if (opts?.env?.AGY_CP_LNK_NAME) {
        return { ok: true, stdout: `C:\\Users\\demo\\Desktop\\${OWN_WIN_SHORTCUT_NAME}`, stderr: '' };
      }
      return { ok: true, stdout: '[]', stderr: '' };
    },
  });
  assert.equal(createdRes.ok, true);
  assert.equal(createdRes.reused, false);
  assert.equal(createdRes.launcher.name, OWN_WIN_SHORTCUT_NAME);
  assert.ok(psCalls.some((e) => e.AGY_CP_LNK_MARKER === OWN_WIN_SHORTCUT_MARKER));
  invalidateLauncherCache();
});
