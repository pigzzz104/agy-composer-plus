import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { resolveLeaseFilePath } from '../src/paths.mjs';

const POST_TIMEOUT_MS = 250;

function extractToolTarget(args) {
  if (!args || typeof args !== 'object') return '';
  const pathCandidate =
    args.Path ||
    args.path ||
    args.TargetFile ||
    args.targetFile ||
    args.file ||
    (Array.isArray(args.edits) && args.edits[0]?.path) ||
    (Array.isArray(args.paths) && args.paths[0]) ||
    '';
  if (typeof pathCandidate === 'string' && pathCandidate.trim()) {
    return basename(pathCandidate.trim().replace(/\\/g, '/')).slice(0, 40);
  }
  const cmdCandidate = args.CommandLine || args.command || args.query || '';
  if (typeof cmdCandidate === 'string' && cmdCandidate.trim()) {
    const firstLine = cmdCandidate.trim().split(/\r?\n/)[0].replace(/\s+/g, ' ');
    return firstLine.slice(0, 36);
  }
  return '';
}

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

async function postHookEvent(port, token, payload) {
  const { default: http } = await import('node:http');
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
              toolTarget: extractToolTarget(payload.toolCall.args),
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
