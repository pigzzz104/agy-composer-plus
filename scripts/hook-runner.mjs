import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';
import { resolveLeaseFilePath } from '../src/paths.mjs';

const POST_TIMEOUT_MS = 250;

function readStdinText() {
  return new Promise((resolve) => {
    let buf = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      buf += chunk;
    });
    process.stdin.on('end', () => resolve(buf));
    process.stdin.on('error', () => resolve(buf));
    process.stdin.resume();
  });
}

function readLease() {
  try {
    const leasePath = resolveLeaseFilePath();
    if (!existsSync(leasePath)) return null;
    const parsed = JSON.parse(readFileSync(leasePath, 'utf8'));
    if (!parsed || !parsed.port || !parsed.token) return null;
    return parsed;
  } catch {
    return null;
  }
}

function postHookEvent(port, token, payload) {
  return new Promise((resolve) => {
    const body = Buffer.from(JSON.stringify(payload), 'utf8');
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/internal/hook',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': body.length,
          'X-Agy-Cp-Token': token,
        },
        timeout: POST_TIMEOUT_MS,
      },
      (res) => {
        res.resume();
        resolve();
      }
    );
    req.on('timeout', () => {
      req.destroy();
      resolve();
    });
    req.on('error', () => resolve());
    req.write(body);
    req.end();
  });
}

async function main() {
  const raw = await readStdinText();
  let payload = {};
  try {
    if (raw.trim()) payload = JSON.parse(raw);
  } catch {
    payload = {};
  }

  const eventName = String(payload?.hookEventName || '').trim();

  if (process.env.AGY_COMPOSER_PLUS_INTERNAL === '1') {
    if (eventName === 'PreToolUse') {
      process.stdout.write(
        JSON.stringify({
          decision: 'deny',
          reason: 'Internal text-only helper disables all tools',
        })
      );
      return;
    }
    process.stdout.write('{}');
    return;
  }

  const lease = readLease();
  if (lease && payload && typeof payload === 'object' && payload.conversationId && eventName) {
    await postHookEvent(lease.port, lease.token, {
      conversationId: payload.conversationId,
      hookEventName: eventName,
      transcriptPath: payload.transcriptPath || '',
      workspacePaths: Array.isArray(payload.workspacePaths) ? payload.workspacePaths : [],
      terminationReason: payload.terminationReason || '',
      toolCall: payload.toolCall
        ? {
            name: payload.toolCall.name || '',
            args: {
              toolSummary: payload.toolCall.args?.toolSummary || '',
            },
          }
        : undefined,
    });
  }

  process.stdout.write('{}');
}

main()
  .catch(() => {
    process.stdout.write('{}');
  })
  .finally(() => {
    process.exit(0);
  });
