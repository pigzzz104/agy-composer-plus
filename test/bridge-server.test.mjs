import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { HandoffRegistry, startBridgeServer } from '../src/bridge-server.mjs';
import { DEFAULT_CONFIG, mergeConfigPatch } from '../src/config-store.mjs';
import { StateTracker } from '../src/state-tracker.mjs';

test('Bridge 正确处理 OPTIONS 预检、精确 Origin 校验与内部接口浏览器拒绝', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-br-'));
  let cfg = structuredClone(DEFAULT_CONFIG);
  const tracker = new StateTracker();
  const handoffRegistry = new HandoffRegistry();
  const allowedOrigin = 'http://127.0.0.1:54738';

  const bridge = await startBridgeServer({
    instanceId: 'inst-1',
    getConfig: () => cfg,
    patchConfig: (p) => {
      cfg = mergeConfigPatch(cfg, p);
      return cfg;
    },
    stateTracker: tracker,
    helium: {
      getStatus: () => ({ predictWorkerActive: false }),
      resetPredictWorker: async () => {},
      drainCleanQueue: async () => {},
    },
    handoffRegistry,
    getAllowedOrigins: () => new Set([allowedOrigin]),
    exportsDir: join(dir, 'exports'),
    handoffsDir: join(dir, 'handoffs'),
  });

  try {
    const base = `http://127.0.0.1:${bridge.port}`;

    const optOk = await fetch(`${base}/api/heartbeat`, {
      method: 'OPTIONS',
      headers: { Origin: allowedOrigin },
    });
    assert.equal(optOk.status, 204);
    assert.equal(optOk.headers.get('access-control-allow-origin'), allowedOrigin);

    const optBad = await fetch(`${base}/api/heartbeat`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(optBad.status, 403);

    const unauth = await fetch(`${base}/api/heartbeat`, {
      method: 'POST',
      headers: { Origin: allowedOrigin, 'Content-Type': 'application/json' },
      body: '{}',
    });
    assert.equal(unauth.status, 401);

    const internalFromBrowser = await fetch(`${base}/internal/hook`, {
      method: 'POST',
      headers: {
        Origin: allowedOrigin,
        'X-Agy-Cp-Token': bridge.token,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    assert.equal(internalFromBrowser.status, 403);

    const internalFromNode = await fetch(`${base}/internal/hook`, {
      method: 'POST',
      headers: {
        'X-Agy-Cp-Token': bridge.token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ conversationId: '11111111-1111-1111-1111-111111111111', hookEventName: 'PreInvocation' }),
    });
    assert.equal(internalFromNode.status, 200);
  } finally {
    await bridge.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('交接事务按窗口隔离、激活后单目标原子领取、防并发双领与超时撤销', () => {
  let now = 1000;
  const reg = new HandoffRegistry({ nowFn: () => now, autoFillTtlMs: 10_000 });
  const tx = reg.create({
    sourceConversationId: 'conv-old',
    sourceTargetId: 'target-1',
    targetProject: 'proj-A',
    text: '交接内容-A',
    archivePath: '/tmp/a.md',
    transcriptPath: '/tmp/t.jsonl',
  });
  const txB = reg.create({
    sourceConversationId: 'conv-old-b',
    sourceTargetId: 'target-2',
    targetProject: 'proj-B',
    text: '交接内容-B',
    archivePath: '/tmp/b.md',
    transcriptPath: '/tmp/t2.jsonl',
  });

  assert.equal(reg.peekForTarget({ targetId: 'target-1', conversationId: 'conv-new', project: 'proj-A' }), null);
  assert.equal(reg.activate({ handoffId: tx.handoffId, targetId: 'target-1' }).ok, true);
  assert.equal(reg.activate({ handoffId: txB.handoffId, targetId: 'target-2' }).ok, true);

  assert.equal(reg.peekForTarget({ targetId: 'target-1', conversationId: 'conv-old', project: 'proj-A' }), null);
  assert.equal(reg.peekForTarget({ targetId: 'target-1', conversationId: 'conv-new', project: '' }), null);
  assert.equal(reg.claim({ handoffId: tx.handoffId, targetId: 'target-1', conversationId: 'conv-new', project: '' }).reason, 'project_mismatch');
  assert.equal(reg.peekForTarget({ targetId: 'target-1', conversationId: 'conv-new', project: 'proj-A' })?.handoffId, tx.handoffId);
  assert.equal(reg.peekForTarget({ targetId: 'target-2', conversationId: 'conv-new-b', project: 'proj-B' })?.handoffId, txB.handoffId);
  assert.equal(reg.getLastManual({ targetId: 'target-1', project: 'proj-A' })?.text, '交接内容-A');
  assert.equal(reg.getLastManual({ targetId: 'target-1', project: 'proj-B' }), null);
  assert.equal(reg.getLastManual({ targetId: 'target-2', project: 'proj-B' })?.text, '交接内容-B');

  const first = reg.claim({ handoffId: tx.handoffId, targetId: 'target-1', conversationId: 'conv-new', project: 'proj-A' });
  assert.equal(first.ok, true);

  const second = reg.claim({ handoffId: tx.handoffId, targetId: 'target-1', conversationId: 'conv-new', project: 'proj-A' });
  assert.equal(second.ok, false);

  assert.equal(reg.consume({ handoffId: tx.handoffId, targetId: 'target-1', ok: true }), true);

  const tx2 = reg.create({
    sourceConversationId: 'conv-old',
    sourceTargetId: 'target-1',
    targetProject: 'proj-A',
    text: '交接2',
    archivePath: '',
    transcriptPath: '',
  });
  assert.equal(reg.activate({ handoffId: tx2.handoffId, targetId: 'target-1' }).ok, true);
  now += 10_500;
  const expired = reg.claim({ handoffId: tx2.handoffId, targetId: 'target-1', conversationId: 'conv-new2', project: 'proj-A' });
  assert.equal(expired.ok, false);
  assert.equal(expired.reason, 'expired');
});

test('配置模型锁定为 gemini-helium-low，拒绝覆写为其他模型', () => {
  const next = mergeConfigPatch(DEFAULT_CONFIG, { predictModel: 'claude-opus-5-5-high' });
  assert.equal(next.predictModel, 'gemini-helium-low');
});

test('/api/prewarm 按功能开关节流预热，且交接推理失败时回滚不残留孤立归档文件', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-prewarm-'));
  let cfg = structuredClone(DEFAULT_CONFIG);
  const tracker = new StateTracker();
  const allowedOrigin = 'http://127.0.0.1:54738';
  const cid = '11111111-2222-3333-4444-555555555555';
  const transcriptPath = join(dir, 'transcript.jsonl');
  const { writeFileSync, readdirSync } = await import('node:fs');
  writeFileSync(
    transcriptPath,
    [
      JSON.stringify({ source: 'USER_EXPLICIT', type: 'USER_INPUT', content: '<USER_REQUEST>\n实现导出优化\n</USER_REQUEST>' }),
      JSON.stringify({ source: 'MODEL', type: 'PLANNER_RESPONSE', content: '已完成方案设计。' }),
    ].join('\n'),
    'utf8'
  );
  tracker.recordHookEvent({ conversationId: cid, hookEventName: 'PreInvocation', transcriptPath });

  let prewarmCalls = 0;
  const handoffsDir = join(dir, 'handoffs');
  const bridge = await startBridgeServer({
    instanceId: 'inst-2',
    getConfig: () => cfg,
    patchConfig: (p) => {
      cfg = mergeConfigPatch(cfg, p);
      return cfg;
    },
    stateTracker: tracker,
    helium: {
      getStatus: () => ({ predictWorkerActive: false }),
      prewarmOneShotStandby: () => {
        prewarmCalls += 1;
        return { warmed: true, reason: 'spawned' };
      },
      generateHandoff: async () => {
        throw new Error('simulated llm error');
      },
      resetPredictWorker: async () => {},
      drainCleanQueue: async () => {},
    },
    getAllowedOrigins: () => new Set([allowedOrigin]),
    exportsDir: join(dir, 'exports'),
    handoffsDir,
  });

  try {
    const base = `http://127.0.0.1:${bridge.port}`;
    const pwOk = await fetch(`${base}/api/prewarm`, {
      method: 'POST',
      headers: { Origin: allowedOrigin, 'X-Agy-Cp-Token': bridge.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'draft' }),
    });
    assert.equal(pwOk.status, 200);
    assert.equal(prewarmCalls, 1);

    cfg = mergeConfigPatch(cfg, { features: { draftPolish: false } });
    const pwDisabled = await fetch(`${base}/api/prewarm`, {
      method: 'POST',
      headers: { Origin: allowedOrigin, 'X-Agy-Cp-Token': bridge.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'draft' }),
    });
    const pwDisabledBody = await pwDisabled.json();
    assert.equal(pwDisabledBody.warmed, false);
    assert.equal(prewarmCalls, 1);

    const handoffFail = await fetch(`${base}/api/handoff/create`, {
      method: 'POST',
      headers: { Origin: allowedOrigin, 'X-Agy-Cp-Token': bridge.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId: cid, title: '测试', targetId: 't1', project: 'p1' }),
    });
    assert.equal(handoffFail.status, 500);
    const leftFiles = readdirSync(handoffsDir);
    assert.equal(leftFiles.length, 0);
  } finally {
    await bridge.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
