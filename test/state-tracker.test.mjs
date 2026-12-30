import assert from 'node:assert/strict';
import test from 'node:test';
import { StateTracker } from '../src/state-tracker.mjs';

test('回合代次防迟到 Stop 与 600ms 停止按钮防抖', () => {
  let now = 1000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  const cid = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

  tracker.bindTargetConversation('t1', cid);
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: true });
  const s1 = tracker.getSnapshot(cid);
  assert.equal(s1.phase, 'running');
  assert.equal(s1.turnEpoch, 1);

  now += 500;
  const stopRes = tracker.recordHookEvent({ conversationId: cid, hookEventName: 'Stop', terminationReason: 'NO_TOOL_CALL' });
  assert.equal(stopRes.deferredStop, true);
  assert.equal(stopRes.shouldPredict, false);
  assert.equal(tracker.getSnapshot(cid).phase, 'running');

  now += 400;
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: true });
  assert.equal(tracker.getSnapshot(cid).phase, 'running');

  now += 5000;
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: false });
  assert.equal(tracker.getSnapshot(cid).phase, 'running');

  now += 700;
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: false });
  assert.equal(tracker.getSnapshot(cid).phase, 'idle');
});

test('短回答延迟 Stop 在停止按钮消失后正确触发一次预测', () => {
  let now = 2000;
  const tracker = new StateTracker({ nowFn: () => now, findTranscriptFn: () => '' });
  const cid = 'bbbbbbbb-cccc-dddd-eeee-ffffffffffff';
  tracker.bindTargetConversation('t1', cid);
  tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: true });

  now += 1200;
  const stopRes = tracker.recordHookEvent({ conversationId: cid, hookEventName: 'Stop', terminationReason: 'NO_TOOL_CALL' });
  assert.equal(stopRes.deferredStop, true);
  assert.equal(stopRes.shouldPredict, false);

  now += 500;
  const stillRunning = tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: true });
  assert.equal(stillRunning.snapshot.phase, 'running');
  assert.equal(stillRunning.shouldPredict, false);

  now += 200;
  const hb = tracker.recordFrontendHeartbeat({ targetId: 't1', conversationId: cid, stopButtonPresent: false });
  assert.equal(hb.snapshot.phase, 'idle');
  assert.equal(hb.shouldPredict, true);
  assert.equal(hb.turnEpoch, 1);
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
