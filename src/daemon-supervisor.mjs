import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveLeaseFilePath, resolveLeaseLockPath } from './paths.mjs';
import { isPidAlive } from './platform-helpers.mjs';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const DAEMON_SCRIPT = join(SRC_DIR, 'daemon.mjs');
const STANDBY_EXIT_CODE = 75;
const STANDBY_CHECK_INTERVAL_MS = 15_000;
const LEASE_TTL_MS = 25_000;

export function hasActiveSupervisedLease() {
  try {
    const leasePath = resolveLeaseFilePath();
    const lockPath = resolveLeaseLockPath(leasePath);
    if (!existsSync(leasePath) || !existsSync(lockPath)) return false;
    const lease = JSON.parse(readFileSync(leasePath, 'utf8'));
    const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
    if (!lease || !lock || lease.instanceId !== lock.instanceId) return false;
    if (lease.supervised !== true) return false;
    if (Date.now() - Number(lease.updatedAtMs || 0) >= LEASE_TTL_MS) return false;
    return isPidAlive(lease.pid);
  } catch {
    return false;
  }
}

export function createDaemonSupervisor({ role = 'mcp', forwardStderr = true, initialDelayMs = 600 } = {}) {
  let shuttingDown = false;
  let daemonChild = null;
  let respawnTimer = null;
  let crashCount = 0;
  let lastSpawnMs = 0;

  function scheduleRespawn(delayMs) {
    if (shuttingDown) return;
    if (respawnTimer) clearTimeout(respawnTimer);
    respawnTimer = setTimeout(() => {
      respawnTimer = null;
      spawnDaemon();
    }, delayMs);
    respawnTimer.unref?.();
  }

  function spawnDaemon() {
    if (shuttingDown) return;
    if (hasActiveSupervisedLease()) {
      crashCount = 0;
      scheduleRespawn(STANDBY_CHECK_INTERVAL_MS);
      return;
    }
    lastSpawnMs = Date.now();
    const childEnv = {
      ...process.env,
      AGY_CP_SUPERVISED: '1',
      AGY_CP_SUPERVISOR_ROLE: role,
    };
    if (process.versions.electron) {
      childEnv.ELECTRON_RUN_AS_NODE = '1';
    }
    const child = spawn(process.execPath, ['--max-semi-space-size=4', DAEMON_SCRIPT], {
      cwd: SRC_DIR,
      windowsHide: true,
      stdio: ['pipe', 'ignore', forwardStderr ? 'pipe' : 'ignore'],
      env: childEnv,
    });
    daemonChild = child;

    if (forwardStderr) {
      child.stderr?.on('data', (chunk) => {
        try {
          process.stderr.write(chunk);
        } catch {
          // 忽略转发异常
        }
      });
    }

    child.on('exit', (code) => {
      if (daemonChild === child) daemonChild = null;
      if (shuttingDown) return;
      if (code === STANDBY_EXIT_CODE) {
        crashCount = 0;
        scheduleRespawn(STANDBY_CHECK_INTERVAL_MS);
        return;
      }
      const elapsed = Date.now() - lastSpawnMs;
      let delayMs = code === 0 ? 5000 : 1200;
      if (elapsed < 10_000) {
        crashCount += 1;
        delayMs = Math.min(30_000, 1000 * 2 ** Math.min(crashCount, 5));
      } else {
        crashCount = 0;
      }
      scheduleRespawn(delayMs);
    });

    child.on('error', () => {
      // 由 exit 回调统一退避重试
    });
  }

  function shutdown({ dispose = true, exitProcess = true } = {}) {
    if (shuttingDown) return;
    shuttingDown = true;
    if (respawnTimer) {
      clearTimeout(respawnTimer);
      respawnTimer = null;
    }
    const child = daemonChild;
    if (!child) {
      if (exitProcess) process.exit(0);
      return;
    }
    const finish = () => {
      if (exitProcess) process.exit(0);
    };
    const forceTimer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // 忽略强杀异常
      }
      finish();
    }, 2600);
    forceTimer.unref?.();

    child.once('exit', () => {
      clearTimeout(forceTimer);
      finish();
    });

    try {
      child.stdin?.write(dispose ? 'SHUTDOWN_DISPOSE\n' : 'SHUTDOWN_KEEP\n');
      child.stdin?.end();
    } catch {
      try {
        child.kill();
      } catch {
        // 忽略异常
      }
      finish();
    }
  }

  return {
    start() {
      if (shuttingDown) return;
      if (initialDelayMs > 0) scheduleRespawn(initialDelayMs);
      else spawnDaemon();
    },
    shutdown,
  };
}
