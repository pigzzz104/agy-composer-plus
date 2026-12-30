import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';
import { discoverAntigravityTargets } from '../src/cdp-targets.mjs';
import { loadConfig, updateConfigTransactional } from '../src/config-store.mjs';
import {
  inspectLauncherStatus,
  installCompatibleLauncher,
  relaunchWithDebug,
  uninstallOwnLauncher,
} from '../src/launcher.mjs';
import { resolveLeaseFilePath } from '../src/paths.mjs';
import { isPidAlive, resolveAgyBinarySync } from '../src/platform-helpers.mjs';

function readLease() {
  try {
    const p = resolveLeaseFilePath();
    if (!existsSync(p)) return null;
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function requestBridge(lease, method, path, body = null) {
  return new Promise((resolve, reject) => {
    if (!lease?.port || !lease?.token) {
      reject(new Error('Daemon offline'));
      return;
    }
    const buf = body ? Buffer.from(JSON.stringify(body), 'utf8') : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: lease.port,
        path,
        method,
        headers: {
          'X-Agy-Cp-Token': lease.token,
          ...(buf ? { 'Content-Type': 'application/json', 'Content-Length': buf.length } : {}),
        },
        timeout: 4000,
      },
      (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (c) => {
          data += c;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data || '{}');
            if (res.statusCode >= 400) reject(new Error(parsed.error || `HTTP ${res.statusCode}`));
            else resolve(parsed);
          } catch (err) {
            reject(err);
          }
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('Bridge timeout'));
    });
    req.on('error', reject);
    if (buf) req.write(buf);
    req.end();
  });
}

async function applyConfigPatch(patch) {
  const lease = readLease();
  if (lease && isPidAlive(lease.pid)) {
    try {
      const res = await requestBridge(lease, 'POST', '/internal/config', patch);
      return { via: 'daemon', config: res.config };
    } catch {
      // 守护离线时回退本地锁写入
    }
  }
  const config = updateConfigTransactional(patch);
  return { via: 'file', config };
}

function printHelp() {
  console.log(
    [
      'Usage: node scripts/cli.mjs <command> [args]',
      '',
      'Commands:',
      '  status                            查看守护进程、CDP 目标、配置与 Helium 预测进程状态',
      '  doctor                            跨平台环境自检，检查 Node、agy CLI、CDP 与启动器状态',
      '  launcher <status|install|relaunch|uninstall> [--force]  检查、生成或复用兼容调试启动器',
      '  toggle <feature> <on|off>         开关模块: progressBar | ghostPredict | draftPolish | exportHandoff',
      '  stale-warn <seconds>              设置静默卡死告警阈值，范围 5 至 120 秒',
      '  max-turns <count>                 设置单会话预测热进程轮数上限，范围 1 至 50',
      '  reset-worker                      重置常驻 Helium 预测进程并触发临时会话清理',
    ].join('\n')
  );
}

async function main() {
  const [cmd, arg1, arg2] = process.argv.slice(2);
  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
    printHelp();
    return;
  }

  if (cmd === 'status') {
    const lease = readLease();
    const alive = Boolean(lease && isPidAlive(lease.pid));
    let remote = null;
    if (alive) {
      try {
        remote = await requestBridge(lease, 'GET', '/internal/status');
      } catch {
        remote = null;
      }
    }
    const cdp = await discoverAntigravityTargets();
    console.log(
      JSON.stringify(
        {
          daemonRunning: Boolean(remote?.ok),
          pid: alive ? lease.pid : null,
          port: alive ? lease.port : null,
          config: remote?.config || loadConfig(),
          worker: remote?.worker || null,
          cdpLivePorts: cdp.livePorts,
          cdpTargetsCount: cdp.targets.length,
        },
        null,
        2
      )
    );
    return;
  }

  if (cmd === 'doctor') {
    const agy = resolveAgyBinarySync();
    const agyExists = agy.source !== 'fallback' && existsSync(agy.path);
    const cdp = await discoverAntigravityTargets();
    const launcher = await inspectLauncherStatus({ forceRefresh: true });
    const lease = readLease();
    console.log(
      JSON.stringify(
        {
          platform: process.platform,
          nodeVersion: process.version,
          nodeExecPath: process.execPath,
          hasWebSocket: typeof globalThis.WebSocket === 'function',
          agyBinary: { ...agy, exists: agyExists },
          devToolsPortFiles: cdp.foundPortFiles,
          cdpLivePorts: cdp.livePorts,
          cdpTargets: cdp.targets.map((t) => ({ targetId: t.targetId, type: t.type, url: t.url })),
          launcher,
          daemonLeaseAlive: Boolean(lease && isPidAlive(lease.pid)),
        },
        null,
        2
      )
    );
    return;
  }

  if (cmd === 'launcher') {
    const sub = arg1 || 'status';
    const forceOwn = process.argv.includes('--force');
    if (sub === 'status') {
      console.log(JSON.stringify(await inspectLauncherStatus({ forceRefresh: true }), null, 2));
      return;
    }
    if (sub === 'install') {
      const res = await installCompatibleLauncher({ forceOwn });
      console.log(JSON.stringify(res, null, 2));
      if (!res.ok) process.exitCode = 1;
      return;
    }
    if (sub === 'relaunch') {
      const res = await relaunchWithDebug({ useExistingLauncher: !forceOwn });
      console.log(JSON.stringify(res, null, 2));
      if (!res.ok) process.exitCode = 1;
      return;
    }
    if (sub === 'uninstall') {
      const res = await uninstallOwnLauncher();
      console.log(JSON.stringify(res, null, 2));
      if (!res.ok) process.exitCode = 1;
      return;
    }
    console.error('参数错误: launcher <status|install|relaunch|uninstall> [--force]');
    process.exitCode = 1;
    return;
  }

  if (cmd === 'toggle') {
    const valid = new Set(['progressBar', 'ghostPredict', 'draftPolish', 'exportHandoff']);
    if (!valid.has(arg1) || (arg2 !== 'on' && arg2 !== 'off')) {
      console.error('参数错误: toggle <progressBar|ghostPredict|draftPolish|exportHandoff> <on|off>');
      process.exitCode = 1;
      return;
    }
    const res = await applyConfigPatch({ features: { [arg1]: arg2 === 'on' } });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === 'stale-warn') {
    const sec = Number(arg1);
    if (!Number.isFinite(sec)) {
      console.error('参数错误: stale-warn <seconds>');
      process.exitCode = 1;
      return;
    }
    const res = await applyConfigPatch({ staleWarnSec: sec });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === 'max-turns') {
    const count = Number(arg1);
    if (!Number.isFinite(count)) {
      console.error('参数错误: max-turns <count>');
      process.exitCode = 1;
      return;
    }
    const res = await applyConfigPatch({ maxTurnsPerWorker: count });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === 'reset-worker') {
    const lease = readLease();
    if (!lease || !isPidAlive(lease.pid)) {
      console.error('守护进程未运行');
      process.exitCode = 1;
      return;
    }
    const res = await requestBridge(lease, 'POST', '/internal/worker/reset');
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  console.error(`未知命令: ${cmd}`);
  printHelp();
  process.exitCode = 1;
}

main().catch((err) => {
  console.error(err?.message || String(err));
  process.exit(1);
});
