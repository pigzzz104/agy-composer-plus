import { existsSync, readFileSync } from 'node:fs';
import { CONFIG_FILE, CONFIG_LOCK_FILE } from './paths.mjs';
import { atomicWriteFileSync, withFileLockSync } from './platform-helpers.mjs';

export const FIXED_PREDICT_MODEL = 'gemini-helium-low';

export const DEFAULT_CONFIG = Object.freeze({
  features: {
    progressBar: true,
    ghostPredict: true,
    draftPolish: true,
    exportHandoff: true,
  },
  staleWarnSec: 15,
  maxTurnsPerWorker: 20,
  idleTimeoutMin: 15,
  predictModel: FIXED_PREDICT_MODEL,
  polishShortcut: 'Alt+Shift+P',
});

function clampInt(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function normalizeConfig(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const f = src.features && typeof src.features === 'object' ? src.features : {};
  return {
    features: {
      progressBar: f.progressBar !== false,
      ghostPredict: f.ghostPredict !== false,
      draftPolish: f.draftPolish !== false,
      exportHandoff: f.exportHandoff !== false,
    },
    staleWarnSec: clampInt(src.staleWarnSec, 5, 120, DEFAULT_CONFIG.staleWarnSec),
    maxTurnsPerWorker: clampInt(src.maxTurnsPerWorker, 1, 50, DEFAULT_CONFIG.maxTurnsPerWorker),
    idleTimeoutMin: clampInt(src.idleTimeoutMin, 2, 120, DEFAULT_CONFIG.idleTimeoutMin),
    predictModel: FIXED_PREDICT_MODEL,
    polishShortcut:
      typeof src.polishShortcut === 'string' && src.polishShortcut.trim()
        ? src.polishShortcut.trim()
        : DEFAULT_CONFIG.polishShortcut,
  };
}

export function mergeConfigPatch(current, patch = {}) {
  const base = normalizeConfig(current);
  const p = patch && typeof patch === 'object' ? patch : {};
  return normalizeConfig({
    ...base,
    ...p,
    features: {
      ...base.features,
      ...(p.features && typeof p.features === 'object' ? p.features : {}),
    },
  });
}

export function loadConfig({ configFile = CONFIG_FILE } = {}) {
  try {
    if (!existsSync(configFile)) return normalizeConfig(DEFAULT_CONFIG);
    const parsed = JSON.parse(readFileSync(configFile, 'utf8'));
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_CONFIG);
  }
}

export function updateConfigTransactional(
  updater,
  { configFile = CONFIG_FILE, lockFile = CONFIG_LOCK_FILE, platform = process.platform } = {}
) {
  return withFileLockSync(lockFile, () => {
    const current = loadConfig({ configFile });
    const nextRaw = typeof updater === 'function' ? updater(current) : mergeConfigPatch(current, updater);
    const next = normalizeConfig(nextRaw);
    atomicWriteFileSync(configFile, `${JSON.stringify(next, null, 2)}\n`, 'utf8', { platform });
    return next;
  });
}
