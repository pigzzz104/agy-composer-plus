import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';
import { resolveDevToolsPortCandidates } from './paths.mjs';

const LOOPBACK_WS_RE = /^ws:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):\d+\//i;
const LOOPBACK_APP_URL_RE = /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):\d+(?:\/|$)/i;
const UUID_ROUTE_RE = /\/c\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:[/?#]|$)/i;

export function parseDevToolsPort(raw) {
  const first = String(raw || '').split(/\r?\n/)[0]?.trim() || '';
  if (!/^\d+$/.test(first)) return null;
  const port = Number(first);
  return Number.isInteger(port) && port > 0 && port <= 65535 ? port : null;
}

export function extractOriginFromUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''));
    return parsed.origin && parsed.origin !== 'null' ? parsed.origin : '';
  } catch {
    return '';
  }
}

export function extractConversationIdFromUrl(rawUrl) {
  const m = String(rawUrl || '').match(UUID_ROUTE_RE);
  return m ? m[1] : '';
}

export function fetchCdpTargetsOnPort(port, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (err, val) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve(val);
    };
    const req = http.get(
      {
        hostname: '127.0.0.1',
        port,
        path: '/json/list',
        agent: false,
        headers: { Connection: 'close' },
      },
      (res) => {
        res.on('error', (err) => done(err));
        if (res.statusCode !== 200) {
          res.resume();
          done(new Error(`CDP HTTP ${res.statusCode}`));
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            done(null, Array.isArray(parsed) ? parsed : []);
          } catch (err) {
            done(err);
          }
        });
      }
    );
    req.setTimeout(timeoutMs, () => req.destroy(new Error('CDP list timeout')));
    req.on('error', (err) => done(err));
  });
}

export function isAntigravityChatTarget(target) {
  if (!target || typeof target !== 'object') return false;
  const wsUrl = String(target.webSocketDebuggerUrl || '').trim();
  const url = String(target.url || '').trim();
  const type = String(target.type || '').toLowerCase();
  if (!LOOPBACK_WS_RE.test(wsUrl)) return false;

  if (type === 'page') {
    if (url.startsWith('data:') || url.startsWith('devtools://') || url.startsWith('chrome://')) {
      return false;
    }
    if (String(target.parentId || '').trim()) return false;
    if (/[?&]extension(?:View|Variant)=/i.test(url)) return false;
    return LOOPBACK_APP_URL_RE.test(url);
  }

  if (type === 'iframe' || type === 'webview') {
    if (!LOOPBACK_APP_URL_RE.test(url)) return false;
    if (/[?&]extension(?:View|Variant)=/i.test(url)) return true;
    return UUID_ROUTE_RE.test(url);
  }

  return false;
}

export async function discoverAntigravityTargets(env = process.env, { platform = process.platform } = {}) {
  const ports = new Set();
  const explicitRaw = String(env?.ANTIGRAVITY_DEVTOOLS_PORT || '').trim();
  if (explicitRaw) {
    for (const part of explicitRaw.split(/[,\s]+/)) {
      const p = parseDevToolsPort(part);
      if (p) ports.add(p);
    }
  }

  const portFiles = resolveDevToolsPortCandidates(env, platform);
  const foundPortFiles = [];
  for (const pf of portFiles) {
    try {
      if (!existsSync(pf)) continue;
      const p = parseDevToolsPort(readFileSync(pf, 'utf8'));
      if (p) {
        ports.add(p);
        foundPortFiles.push({ file: pf, port: p });
      }
    } catch {
      // 忽略不可读文件
    }
  }

  const targets = [];
  const seenWs = new Set();
  const livePorts = [];

  await Promise.all(
    Array.from(ports).map(async (port) => {
      try {
        const list = await fetchCdpTargetsOnPort(port);
        livePorts.push(port);
        for (const item of list) {
          if (!isAntigravityChatTarget(item)) continue;
          const wsUrl = String(item.webSocketDebuggerUrl || '').trim();
          if (seenWs.has(wsUrl)) continue;
          seenWs.add(wsUrl);
          const targetId = String(item.id || '').trim() || `${port}:${wsUrl.slice(-16)}`;
          targets.push({
            targetId: `${port}:${targetId}`,
            rawId: targetId,
            port,
            type: String(item.type || ''),
            title: String(item.title || ''),
            url: String(item.url || ''),
            origin: extractOriginFromUrl(item.url),
            conversationId: extractConversationIdFromUrl(item.url),
            wsUrl,
          });
        }
      } catch {
        // 忽略未监听或超时端口
      }
    })
  );

  return {
    ports: Array.from(ports),
    livePorts,
    foundPortFiles,
    targets,
  };
}
