import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
export const PLUGIN_ROOT = dirname(SRC_DIR);
export const PLUGIN_MANIFEST_FILE = join(PLUGIN_ROOT, 'plugin.json');

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function resolveGeminiBaseDir(env = process.env, homeDir = homedir()) {
  const override = String(env?.ANTIGRAVITY_GEMINI_DIR || '').trim();
  return override || join(homeDir, '.gemini');
}

export function resolveCliAppDataDir(env = process.env, homeDir = homedir()) {
  return join(resolveGeminiBaseDir(env, homeDir), 'antigravity-cli');
}

export function resolveDataDir(env = process.env, homeDir = homedir()) {
  const override = String(env?.AGY_CP_DATA_DIR || '').trim();
  if (override) return resolve(override);
  return join(resolveGeminiBaseDir(env, homeDir), 'agy-composer-plus-data');
}

export const DATA_DIR = resolveDataDir();
export const RUNTIME_DIR = join(DATA_DIR, 'runtime');
export const WORKER_CWD_DIR = join(DATA_DIR, 'worker-cwd');
export const EXPORTS_DIR = join(DATA_DIR, 'exports');
export const HANDOFFS_DIR = join(DATA_DIR, 'handoffs');
export const CONFIG_FILE = join(DATA_DIR, 'config.json');
export const CONFIG_LOCK_FILE = join(RUNTIME_DIR, 'config.json.lock');
export const LEDGER_FILE = join(RUNTIME_DIR, 'session-ledger.json');
export const LEDGER_LOCK_FILE = join(RUNTIME_DIR, 'session-ledger.lock');

export function normalizePathKey(rawPath, platform = process.platform) {
  const s = String(rawPath || '').trim();
  if (!s) return '';
  if (platform === 'win32') {
    return s.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
  }
  return s.replace(/\/+$/, '');
}

export function resolveLeaseFilePath(env = process.env, homeDir = homedir(), platform = process.platform) {
  const dataDir = resolveDataDir(env, homeDir);
  const key = normalizePathKey(dataDir, platform);
  const hash = createHash('sha256').update(key || 'default').digest('hex').slice(0, 10);
  return join(dataDir, 'runtime', `daemon-lease-${hash}.json`);
}

export function resolveLeaseLockPath(leasePath) {
  return `${leasePath}.lock`;
}

export function resolveTakeoverLockPath(leasePath) {
  return `${leasePath}.takeover.lock`;
}

export function isSameFilePath(a, b, platform = process.platform) {
  const sa = normalizePathKey(a, platform);
  const sb = normalizePathKey(b, platform);
  return sa === sb;
}

export function expandUserPath(rawPath, homeDir = homedir()) {
  const clean = String(rawPath || '').trim();
  if (!clean) return '';
  if (clean === '~') return homeDir;
  if (clean.startsWith('~/') || clean.startsWith('~\\')) {
    return join(homeDir, clean.slice(2));
  }
  return resolve(clean);
}

export function resolveTranscriptCandidates(conversationId, env = process.env, homeDir = homedir()) {
  const cid = String(conversationId || '').trim();
  if (!UUID_RE.test(cid)) {
    return [];
  }
  const base = resolveGeminiBaseDir(env, homeDir);
  return [
    join(base, 'antigravity', 'brain', cid, '.system_generated', 'logs', 'transcript.jsonl'),
    join(base, 'antigravity-ide', 'brain', cid, '.system_generated', 'logs', 'transcript.jsonl'),
    join(base, 'antigravity-cli', 'brain', cid, '.system_generated', 'logs', 'transcript.jsonl'),
  ];
}

export function resolveDevToolsPortCandidates(env = process.env, platform = process.platform, homeDir = homedir()) {
  const explicit = String(env?.ANTIGRAVITY_DEVTOOLS_PORT_FILE || '').trim();
  if (explicit) return [explicit];

  const out = [];
  const seen = new Set();
  const push = (p) => {
    const clean = String(p || '').trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  };

  const explicitUserData = String(env?.ANTIGRAVITY_USER_DATA_DIR || '').trim();
  if (explicitUserData) push(join(explicitUserData, 'DevToolsActivePort'));

  const portableRoot = String(env?.VSCODE_PORTABLE || '').trim();

  if (platform === 'darwin') {
    push(join(homeDir, 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort'));
    push(join(homeDir, 'Library', 'Application Support', 'Antigravity Desktop', 'DevToolsActivePort'));
    push(join(homeDir, 'Library', 'Application Support', 'Antigravity IDE', 'DevToolsActivePort'));
    push(join(homeDir, 'Library', 'Application Support', 'antigravity', 'DevToolsActivePort'));
    push(join(homeDir, '.config', 'Antigravity', 'DevToolsActivePort'));
    if (portableRoot) push(join(portableRoot, 'user-data', 'DevToolsActivePort'));
    return out;
  }

  if (platform === 'win32') {
    const appData = String(env?.APPDATA || '').trim() || join(homeDir, 'AppData', 'Roaming');
    const localAppData = String(env?.LOCALAPPDATA || '').trim() || join(homeDir, 'AppData', 'Local');
    push(join(appData, 'Antigravity', 'DevToolsActivePort'));
    push(join(localAppData, 'Antigravity', 'DevToolsActivePort'));
    push(join(appData, 'Antigravity Desktop', 'DevToolsActivePort'));
    push(join(localAppData, 'Antigravity Desktop', 'DevToolsActivePort'));
    push(join(appData, 'Antigravity IDE', 'DevToolsActivePort'));
    push(join(localAppData, 'Antigravity IDE', 'DevToolsActivePort'));
    if (portableRoot) push(join(portableRoot, 'user-data', 'DevToolsActivePort'));
    return out;
  }

  const configHome = String(env?.XDG_CONFIG_HOME || '').trim() || join(homeDir, '.config');
  push(join(configHome, 'Antigravity', 'DevToolsActivePort'));
  push(join(configHome, 'Antigravity IDE', 'DevToolsActivePort'));
  push(join(configHome, 'antigravity', 'DevToolsActivePort'));
  if (configHome !== join(homeDir, '.config')) {
    push(join(homeDir, '.config', 'Antigravity', 'DevToolsActivePort'));
    push(join(homeDir, '.config', 'Antigravity IDE', 'DevToolsActivePort'));
  }
  if (portableRoot) push(join(portableRoot, 'user-data', 'DevToolsActivePort'));

  for (const root of [join(homeDir, '.var', 'app'), join(homeDir, 'snap')]) {
    try {
      for (const entry of readdirSync(root)) {
        if (!/antigravity/i.test(entry)) continue;
        if (root.includes('.var')) {
          push(join(root, entry, 'config', 'Antigravity', 'DevToolsActivePort'));
          push(join(root, entry, 'config', 'Antigravity IDE', 'DevToolsActivePort'));
        } else {
          push(join(root, entry, 'current', '.config', 'Antigravity', 'DevToolsActivePort'));
          push(join(root, entry, 'current', '.config', 'Antigravity IDE', 'DevToolsActivePort'));
        }
      }
    } catch {
      // 忽略不可读目录
    }
  }

  return out;
}
