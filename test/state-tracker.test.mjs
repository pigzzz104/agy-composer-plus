import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDisposeExpression, buildInjectionExpression } from '../src/page-bundle.mjs';
import { StateTracker } from '../src/state-tracker.mjs';

test('回合运行中按钮短暂缺失或有正文增长不闪烁结束，且 Stop 后冷却窗阻止残留按钮重启', () => {
  let now = 1000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  const cid = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

  tracker.bindTargetConversation('t1', cid);
  tracker.recordHookEvent({ conversationId: cid, hookEventName: 'PreInvocation' });
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: true });
  const s1 = tracker.getSnapshot(cid);
  assert.equal(s1.phase, 'running');
  assert.equal(s1.turnEpoch, 1);

  now += 700;
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: false, responseCharCount: 120, contentGrew: true });
  now += 700;
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: false, responseCharCount: 240, contentGrew: true });
  assert.equal(tracker.getSnapshot(cid).phase, 'running');

  now += 500;
  const stopRes = tracker.recordHookEvent({ conversationId: cid, hookEventName: 'Stop', terminationReason: 'NO_TOOL_CALL' });
  assert.equal(stopRes.deferredStop, true);

  now += 200;
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: true, responseCharCount: 300, contentGrew: true });
  assert.equal(tracker.getSnapshot(cid).phase, 'running');

  now += 400;
  const fin = tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: false, responseCharCount: 300 });
  assert.equal(fin.snapshot.phase, 'idle');
  assert.equal(fin.shouldPredict, true);

  now += 400;
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: true });
  assert.equal(tracker.getSnapshot(cid).phase, 'idle');
});

test('短回答延迟 Stop 在停止按钮消失且满确认窗后触发一次预测，后续工具活动撤销待确认 Stop', () => {
  let now = 2000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  const cid = 'bbbbbbbb-cccc-dddd-eeee-ffffffffffff';
  tracker.bindTargetConversation('t1', cid);
  tracker.recordHookEvent({ conversationId: cid, hookEventName: 'PreInvocation' });
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: true });

  now += 1200;
  const stopRes = tracker.recordHookEvent({ conversationId: cid, hookEventName: 'Stop', terminationReason: 'NO_TOOL_CALL' });
  assert.equal(stopRes.deferredStop, true);
  assert.equal(stopRes.shouldPredict, false);

  now += 600;
  const hb = tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: false });
  assert.equal(hb.snapshot.phase, 'idle');
  assert.equal(hb.shouldPredict, true);
  assert.equal(hb.turnEpoch, 1);

  now += 3000;
  tracker.recordHookEvent({ conversationId: cid, hookEventName: 'PreInvocation' });
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: true });
  assert.equal(tracker.getSnapshot(cid).stepsTotal, 0);
  tracker.recordHookEvent({ conversationId: cid, hookEventName: 'Stop', terminationReason: 'NO_TOOL_CALL' });
  tracker.recordHookEvent({ conversationId: cid, hookEventName: 'PostToolUse' });
  now += 700;
  const keepRunning = tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: false });
  assert.equal(keepRunning.snapshot.phase, 'running');
});

test('流式心跳绑定 turnEpoch 并在超过阈值时触发静默告警', () => {
  let now = 10_000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  const cid = '11111111-1111-1111-1111-111111111111';

  tracker.bindTargetConversation('t1', cid);
  tracker.recordHookEvent({ conversationId: cid, hookEventName: 'PreInvocation' });
  const epoch = tracker.getSnapshot(cid).turnEpoch;

  assert.equal(tracker.recordStreamActivity(cid, epoch + 99, 512), false);

  now += 5000;
  assert.equal(tracker.recordStreamActivity(cid, epoch, 2048), true);
  let snap = tracker.getSnapshot(cid, { staleWarnSec: 15 });
  assert.equal(snap.stageLabel, '正在接收模型输出');
  assert.equal(snap.isStale, false);

  now += 16_000;
  snap = tracker.getSnapshot(cid, { staleWarnSec: 15 });
  assert.equal(snap.isStale, true);
  assert.equal(snap.silentSec, 16);

  now += 1000;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    stepsDone: 2,
    stepsTotal: 4,
    activeStepTitle: '实现步骤百分比',
    contentCharCount: 100,
    contentGrew: true,
  });
  now += 1000;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    stepsDone: 2,
    stepsTotal: 4,
    activeStepTitle: '实现步骤百分比',
    contentCharCount: 220,
    contentGrew: true,
  });
  snap = tracker.getSnapshot(cid, { staleWarnSec: 15 });
  assert.equal(snap.isStale, false);
  assert.equal(snap.percent, 50);
  assert.equal(snap.activeStepTitle, '实现步骤百分比');
  assert.equal(snap.generatedCharsThisTurn, 120);
  assert.match(snap.liveRateText, /字\/s$/);
});

test('四段子状态拆解：思考停滞进入后台生成工具参数、工具目标文件名与正文输出', () => {
  let now = 50_000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  const cid = '22222222-3333-4444-5555-666666666666';

  tracker.bindTargetConversation('t1', cid);
  const pre = tracker.recordHookEvent({ conversationId: cid, hookEventName: 'PreInvocation' });
  assert.equal(pre.shouldPrewarm, true);

  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    thinkingActive: true,
    thinkingExpanded: true,
    thinkingCharCount: 40,
    responseCharCount: 0,
  });
  now += 1000;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    thinkingActive: true,
    thinkingExpanded: true,
    thinkingCharCount: 160,
    responseCharCount: 0,
  });
  let snap = tracker.getSnapshot(cid);
  assert.equal(snap.subStage, 'thinking');
  assert.equal(snap.stageLabel, '思考中');
  assert.match(snap.liveRateText, /字\/s$/);

  now += 5000;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    thinkingActive: true,
    thinkingExpanded: true,
    thinkingCharCount: 160,
    responseCharCount: 0,
  });
  snap = tracker.getSnapshot(cid);
  assert.equal(snap.subStage, 'tool_args_generating');
  assert.match(snap.stageLabel, /思考已停，后台生成工具参数或代码/);

  now += 1000;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    thinkingActive: true,
    thinkingExpanded: false,
    thinkingCharCount: 0,
    responseCharCount: 0,
  });
  snap = tracker.getSnapshot(cid);
  assert.equal(snap.subStage, 'thinking');
  assert.match(snap.stageLabel, /思考或生成工具参数中/);

  now += 1000;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    waitingForUser: true,
    waitingLabel: '等待你确认操作',
  });
  snap = tracker.getSnapshot(cid);
  assert.equal(snap.subStage, 'waiting_user');
  assert.equal(snap.isStale, false);

  now += 1000;
  tracker.recordHookEvent({
    conversationId: cid,
    hookEventName: 'PreToolUse',
    toolCall: { name: 'write_file', args: { toolTarget: 'page-bundle.mjs' } },
  });
  snap = tracker.getSnapshot(cid);
  assert.equal(snap.subStage, 'tool_running');
  assert.equal(snap.stageLabel, '正在写入 page-bundle.mjs');

  now += 1000;
  tracker.recordHookEvent({ conversationId: cid, hookEventName: 'PostToolUse' });
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    thinkingActive: false,
    thinkingCharCount: 160,
    responseCharCount: 180,
  });
  snap = tracker.getSnapshot(cid);
  assert.equal(snap.subStage, 'responding');
  assert.equal(snap.stageLabel, '正在输出回复');
});

test('思考态与无关页面字符增长期间绝不误显示正在输出回复', () => {
  let now = 80_000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  const cid = '33333333-4444-5555-6666-777777777777';

  tracker.bindTargetConversation('t1', cid);
  tracker.recordHookEvent({ conversationId: cid, hookEventName: 'PreInvocation' });

  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    thinkingActive: false,
    responseCharCount: 40,
    contentCharCount: 200,
    contentGrew: true,
  });
  now += 500;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    thinkingActive: false,
    responseCharCount: 120,
    contentCharCount: 280,
    contentGrew: true,
  });
  assert.equal(tracker.getSnapshot(cid).stageLabel, '正在输出回复');

  now += 500;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    thinkingActive: true,
    thinkingExpanded: false,
    responseCharCount: 120,
    contentCharCount: 340,
    contentGrew: true,
  });
  let snap = tracker.getSnapshot(cid);
  assert.equal(snap.subStage, 'thinking');
  assert.notEqual(snap.stageLabel, '正在输出回复');

  now += 600;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    thinkingActive: false,
    responseCharCount: 120,
    contentCharCount: 410,
    contentGrew: true,
  });
  snap = tracker.getSnapshot(cid);
  assert.notEqual(snap.stageLabel, '正在输出回复');
});

test('停止按钮消失但工作气泡仍活跃时保持显示，识别 Running 工具与折叠工作焦点且 22s 不误报静默', () => {
  let now = 100_000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  const cid = '44444444-5555-6666-7777-888888888888';

  tracker.bindTargetConversation('t1', cid);
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    agentWorkingDom: true,
    domFocusLabel: '检查现有单元测试并规划修复方案',
    runningToolCount: 1,
    domStageHint: '运行全量单测',
  });
  let snap = tracker.getSnapshot(cid, { staleWarnSec: 15 });
  assert.equal(snap.phase, 'running');
  assert.equal(snap.subStage, 'tool_running');
  assert.equal(snap.stageLabel, '正在执行 运行全量单测');

  now += 22_000;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: false,
    agentWorkingDom: true,
    domFocusLabel: '检查现有单元测试并规划修复方案',
    runningToolCount: 0,
    domStageHint: '',
  });
  snap = tracker.getSnapshot(cid, { staleWarnSec: 15 });
  assert.equal(snap.phase, 'running');
  assert.equal(snap.subStage, 'working_focus');
  assert.equal(snap.stageLabel, '检查现有单元测试并规划修复方案');
  assert.equal(snap.isStale, false);

  now += 26_000;
  snap = tracker.getSnapshot(cid, { staleWarnSec: 15 });
  assert.equal(snap.isStale, true);

  now += 5000;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: false,
    agentWorkingDom: false,
  });
  now += 4500;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: false,
    agentWorkingDom: false,
  });
  assert.equal(tracker.getSnapshot(cid).phase, 'idle');
});

test('无 Stop 钩子但本轮有实质正文回复时，前端自然收尾也触发一次预测', () => {
  let now = 200_000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  const cid = '55555555-6666-7777-8888-999999999999';

  tracker.bindTargetConversation('t1', cid);
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    agentWorkingDom: true,
    responseCharCount: 10,
  });
  now += 1000;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    agentWorkingDom: true,
    responseCharCount: 120,
  });
  now += 1000;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: false,
    agentWorkingDom: false,
    responseCharCount: 120,
  });
  now += 4500;
  const fin = tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: false,
    agentWorkingDom: false,
    responseCharCount: 120,
  });
  assert.equal(fin.snapshot.phase, 'idle');
  assert.equal(fin.shouldPredict, true);
});

test('最终回复正文开始增长时即使思考触发器滞后也立即切换为正在输出回复', () => {
  let now = 250_000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  const cid = '66666666-7777-8888-9999-000000000000';

  tracker.bindTargetConversation('t1', cid);
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    agentWorkingDom: true,
    thinkingActive: true,
    thinkingExpanded: false,
    responseCharCount: 0,
  });
  assert.equal(tracker.getSnapshot(cid).subStage, 'thinking');

  now += 800;
  tracker.recordFrontendHeartbeat({
    targetId: 't1',
    conversationId: cid,
    stopButtonPresent: true,
    agentWorkingDom: true,
    thinkingActive: true,
    thinkingExpanded: false,
    responseCharCount: 95,
  });
  const snap = tracker.getSnapshot(cid);
  assert.equal(snap.subStage, 'responding');
  assert.equal(snap.stageLabel, '正在输出回复');
  assert.match(snap.liveRateText, /字\/s$/);
});

test('页面注入与卸载脚本编译语法合法', () => {
  const expr = buildInjectionExpression({
    bridgePort: 65500,
    bridgeToken: 'test-token',
    daemonInstanceId: 'inst-1',
    targetId: 'target-1',
    config: { features: { progressBar: true, ghostPredict: true, draftPolish: true, exportHandoff: true } },
  });
  assert.doesNotThrow(() => new Function(expr));
  assert.doesNotThrow(() => new Function(buildDisposeExpression('inst-1')));
});

test('孤立 pendingStop 会话在切走窗口后可被自动回收，不挤爆新绑定会话', () => {
  let now = 500_000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  for (let i = 0; i < 50; i++) {
    const cid = `orphan-${String(i).padStart(4, '0')}`;
    tracker.recordHookEvent({ conversationId: cid, hookEventName: 'PreInvocation' });
    tracker.recordHookEvent({ conversationId: cid, hookEventName: 'Stop', terminationReason: 'NO_TOOL_CALL' });
    now += 10;
  }

  now += 1000;
  const activeCid = 'active-main-session';
  tracker.bindTargetConversation('t-main', activeCid);
  const hb = tracker.recordFrontendHeartbeat(
    { targetId: 't-main', conversationId: activeCid, stopButtonPresent: true, agentWorkingDom: true },
    { staleWarnSec: 20 }
  );
  assert.equal(hb.snapshot.phase, 'running');
  assert.equal(tracker.getSnapshot(activeCid, { staleWarnSec: 20 }).phase, 'running');
});

test('页面隐藏心跳不误杀运行中任务，且允许已到确认窗的 Stop 正常收尾触发预测', () => {
  let now = 600_000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  const cid = 'hidden-tab-session';
  tracker.bindTargetConversation('t-hidden', cid);
  tracker.recordHookEvent({ conversationId: cid, hookEventName: 'PreInvocation' });

  now += 5000;
  const hbRunning = tracker.recordFrontendHeartbeat(
    { targetId: 't-hidden', conversationId: cid, hidden: true },
    { staleWarnSec: 15 }
  );
  assert.equal(hbRunning.snapshot.phase, 'running');
  assert.equal(hbRunning.shouldPredict, false);

  tracker.recordHookEvent({ conversationId: cid, hookEventName: 'Stop', terminationReason: 'NO_TOOL_CALL' });
  now += 600;
  const hbDone = tracker.recordFrontendHeartbeat(
    { targetId: 't-hidden', conversationId: cid, hidden: true },
    { staleWarnSec: 15 }
  );
  assert.equal(hbDone.snapshot.phase, 'idle');
  assert.equal(hbDone.shouldPredict, true);
});
