import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import {
  HeliumInferenceManager,
  purgeCliConversationArtifacts,
  SessionLedger,
  sweepOrphanComposerBrainDirs,
} from '../src/helium-worker.mjs';

function createMockChild(cliCid, replyMap, { splitUtf8 = false } = {}) {
  const child = new EventEmitter();
  child.pid = 999900 + Math.floor(Math.random() * 90);
  child.exitCode = null;
  child.signalCode = null;
  child.stdin = new PassThrough();
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  let turn = 0;

  let initSent = false;
  const sendInitOnce = () => {
    if (initSent) return;
    initSent = true;
    child.stdout.write(`${JSON.stringify({ event: 'init', conversation_id: cliCid })}\n`);
  };

  let inBuf = '';
  child.stdin.on('data', (chunk) => {
    inBuf += chunk.toString('utf8');
    const lines = inBuf.split('\n');
    inBuf = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      turn += 1;
      const parsed = JSON.parse(line);
      const replyText = replyMap(parsed.message.content, turn);
      const payload = `${JSON.stringify({
        event: 'result',
        result: { conversation_id: cliCid, status: 'SUCCESS', response: replyText, num_turns: turn },
      })}\n`;
      setTimeout(() => {
        sendInitOnce();
        if (splitUtf8) {
          const raw = Buffer.from(payload, 'utf8');
          const mid = Math.floor(raw.length / 2);
          child.stdout.write(raw.subarray(0, mid));
          setTimeout(() => child.stdout.write(raw.subarray(mid)), 10);
        } else {
          child.stdout.write(payload);
        }
      }, 5);
    }
  });

  child.stdin.on('end', () => {
    setTimeout(() => {
      if (child.exitCode === null) {
        child.exitCode = 0;
        child.emit('exit', 0);
      }
    }, 10);
  });

  child.kill = () => {
    if (child.exitCode === null) {
      child.exitCode = 0;
      child.emit('exit', 0);
    }
  };

  return child;
}

test('同会话复用预测热进程、跨会话强制切换隔离，且 UTF-8 半行分帧不乱码', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-hw-'));
  try {
    const ledger = new SessionLedger({
      ledgerFile: join(dir, 'ledger.json'),
      lockFile: join(dir, 'ledger.lock'),
    });
    const spawned = [];
    const cleaned = [];

    const manager = new HeliumInferenceManager({
      workerCwd: join(dir, 'cwd'),
      ledger,
      spawnAgyFn: (args, opts) => {
        spawned.push({ args, task: opts.task });
        if (opts.task === 'clean') {
          cleaned.push(args[args.length - 1]);
          const cleanChild = new EventEmitter();
          cleanChild.stdout = new PassThrough();
          cleanChild.stderr = new PassThrough();
          cleanChild.stdin = new PassThrough();
          setImmediate(() => {
            cleanChild.exitCode = 0;
            cleanChild.emit('exit', 0);
          });
          return cleanChild;
        }
        const idx = spawned.filter((s) => s.task === 'predict').length;
        return createMockChild(`cli-cid-${idx}`, (_prompt, t) => `下一步建议中文测试-${idx}-${t}`, { splitUtf8: true });
      },
      terminateFn: async (child) => {
        child.kill();
      },
    });

    await manager.drainCleanQueue();
    const r1 = await manager.predictForConversation('conv-A', 'prompt 1');
    const r2 = await manager.predictForConversation('conv-A', 'prompt 2');
    assert.equal(r1.text, '下一步建议中文测试-1-1');
    assert.equal(r2.text, '下一步建议中文测试-1-2');
    assert.equal(spawned.filter((s) => s.task === 'predict').length, 1);

    const r3 = await manager.predictForConversation('conv-B', 'prompt 3');
    assert.equal(r3.text, '下一步建议中文测试-2-1');
    assert.equal(spawned.filter((s) => s.task === 'predict').length, 2);

    await manager.dispose();
    assert.ok(cleaned.includes('cli-cid-1'));
    assert.ok(cleaned.includes('cli-cid-2'));
    assert.equal(ledger.listAll().length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('stdin 异步 EPIPE 错误收敛为请求失败且不崩溃，dispose 等待全部清理完成后清空账本', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-epipe-'));
  try {
    const ledger = new SessionLedger({
      ledgerFile: join(dir, 'ledger.json'),
      lockFile: join(dir, 'ledger.lock'),
    });
    const manager = new HeliumInferenceManager({
      workerCwd: join(dir, 'cwd'),
      ledger,
      spawnAgyFn: (args, opts) => {
        const c = new EventEmitter();
        c.pid = 22222;
        c.exitCode = null;
        c.signalCode = null;
        c.stdin = new PassThrough();
        c.stdout = new PassThrough();
        c.stderr = new PassThrough();
        c.kill = () => {
          if (c.exitCode === null) {
            c.exitCode = 1;
            c.emit('exit', 1);
          }
        };
        if (opts.task === 'clean') {
          setTimeout(() => {
            c.exitCode = 0;
            c.emit('exit', 0);
          }, 30);
          return c;
        }
        setTimeout(() => {
          c.stdout.write(`${JSON.stringify({ event: 'init', conversation_id: 'cli-epipe-1' })}\n`);
          c.stdin.emit('error', Object.assign(new Error('write EPIPE'), { code: 'EPIPE' }));
        }, 10);
        return c;
      },
      terminateFn: async (child) => child.kill(),
    });

    await assert.rejects(() => manager.predictForConversation('conv-epipe', 'hello'), /EPIPE/);
    await manager.dispose();
    assert.equal(ledger.listAll().length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('润色走独立一次性进程，不与预测共享会话', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-polish-'));
  try {
    const ledger = new SessionLedger({
      ledgerFile: join(dir, 'ledger.json'),
      lockFile: join(dir, 'ledger.lock'),
    });
    const tasks = [];
    const manager = new HeliumInferenceManager({
      workerCwd: join(dir, 'cwd'),
      ledger,
      spawnAgyFn: (args, opts) => {
        tasks.push(opts.task);
        if (opts.task === 'clean') {
          const c = new EventEmitter();
          c.stdout = new PassThrough();
          c.stderr = new PassThrough();
          c.stdin = new PassThrough();
          setImmediate(() => {
            c.exitCode = 0;
            c.emit('exit', 0);
          });
          return c;
        }
        return createMockChild(`polish-cid-${tasks.length}`, () => '润色后的清晰指令');
      },
      terminateFn: async (child) => child.kill(),
    });

    const out = await manager.polishDraft('帮我改一下这个');
    assert.equal(out.text, '润色后的清晰指令');
    assert.equal(manager.getStatus().predictWorkerActive, false);
    await manager.dispose();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('预热备用一次性进程被润色领用时不重复拉起，用完立即隔离清理', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-standby-'));
  try {
    const ledger = new SessionLedger({
      ledgerFile: join(dir, 'ledger.json'),
      lockFile: join(dir, 'ledger.lock'),
    });
    const spawned = [];
    const manager = new HeliumInferenceManager({
      workerCwd: join(dir, 'cwd'),
      ledger,
      spawnAgyFn: (args, opts) => {
        spawned.push(opts.task);
        if (opts.task === 'clean') {
          const c = new EventEmitter();
          c.stdout = new PassThrough();
          c.stderr = new PassThrough();
          c.stdin = new PassThrough();
          setImmediate(() => {
            c.exitCode = 0;
            c.emit('exit', 0);
          });
          return c;
        }
        return createMockChild(`standby-cid-${spawned.length}`, () => '极速润色结果');
      },
      terminateFn: async (child) => child.kill(),
    });

    manager.prewarmOneShotStandby();
    assert.equal(spawned.filter((t) => t === 'standby').length, 1);

    const out = await manager.runIsolatedOneShot('测试草稿', { task: 'polish', rewarm: false });
    assert.equal(out.text, '极速润色结果');
    assert.equal(spawned.filter((t) => t === 'polish').length, 0);

    await manager.dispose();
    assert.equal(ledger.listAll().length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('预热备用进程异步 ENOENT 触发安全降级与退避，且 dispose 终止全部执行中的一次性任务', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-dispose-'));
  try {
    const ledger = new SessionLedger({
      ledgerFile: join(dir, 'ledger.json'),
      lockFile: join(dir, 'ledger.lock'),
    });
    let spawnCount = 0;
    const terminated = [];

    const errManager = new HeliumInferenceManager({
      workerCwd: join(dir, 'cwd'),
      ledger,
      spawnAgyFn: () => {
        spawnCount += 1;
        const c = new EventEmitter();
        c.pid = 999800 + spawnCount;
        c.exitCode = null;
        c.signalCode = null;
        c.stdin = new PassThrough();
        c.stdout = new PassThrough();
        c.stderr = new PassThrough();
        c.kill = () => {
          c.exitCode = 1;
          c.emit('exit', 1);
        };
        setImmediate(() => c.emit('error', Object.assign(new Error('spawn agy ENOENT'), { code: 'ENOENT' })));
        return c;
      },
      terminateFn: async (child) => {
        terminated.push(child.pid);
        child.kill();
      },
    });

    errManager.prewarmOneShotStandby();
    await new Promise((r) => setTimeout(r, 30));
    errManager.prewarmOneShotStandby();
    assert.equal(spawnCount, 1);
    await assert.rejects(() => errManager.polishDraft('测试'), /未找到 agy CLI/);
    await errManager.dispose();

    const activeManager = new HeliumInferenceManager({
      workerCwd: join(dir, 'cwd2'),
      ledger,
      spawnAgyFn: (_args, opts) => {
        const c = new EventEmitter();
        c.pid = 999850 + terminated.length;
        c.exitCode = null;
        c.signalCode = null;
        c.stdin = new PassThrough();
        c.stdout = new PassThrough();
        c.stderr = new PassThrough();
        c.kill = () => {
          if (c.exitCode === null) {
            c.exitCode = 0;
            c.emit('exit', 0);
          }
        };
        if (opts.task === 'clean') {
          setImmediate(() => c.kill());
        }
        return c;
      },
      terminateFn: async (child) => {
        terminated.push(child.pid);
        child.kill();
      },
    });

    const beforeTerm = terminated.length;
    const p1 = activeManager.predictOneShot('p1').catch(() => 'aborted');
    const p2 = activeManager.polishDraft('p2').catch(() => 'aborted');
    await new Promise((r) => setTimeout(r, 15));
    await activeManager.dispose();
    assert.equal(await p1, 'aborted');
    assert.equal(await p2, 'aborted');
    assert.ok(terminated.length - beforeTerm >= 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('收到 result 立即返回不阻塞等待子进程退出，且 dispose 完整等待全部后台清理与丢弃 standby 完成', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-async-clean-'));
  try {
    const ledger = new SessionLedger({
      ledgerFile: join(dir, 'ledger.json'),
      lockFile: join(dir, 'ledger.lock'),
    });
    const spawnedArgs = [];
    let terminateFinishedCount = 0;

    const manager = new HeliumInferenceManager({
      workerCwd: join(dir, 'cwd'),
      ledger,
      spawnAgyFn: (args, opts) => {
        spawnedArgs.push(args);
        if (opts.task === 'clean') {
          const c = new EventEmitter();
          c.stdout = new PassThrough();
          c.stderr = new PassThrough();
          c.stdin = new PassThrough();
          setImmediate(() => {
            c.exitCode = 0;
            c.emit('exit', 0);
          });
          return c;
        }
        return createMockChild(`async-cid-${spawnedArgs.length}`, () => '极速返回结果');
      },
      terminateFn: async (child) => {
        await new Promise((r) => setTimeout(r, 120));
        terminateFinishedCount += 1;
        child.kill();
      },
    });

    const w1 = manager.prewarmOneShotStandby();
    assert.equal(w1.warmed, true);
    const w2 = manager.prewarmOneShotStandby();
    assert.equal(w2.reason, 'already_warm');

    const t0 = Date.now();
    const res = await manager.runIsolatedOneShot('测试润色', { task: 'polish', rewarm: false });
    const elapsedMs = Date.now() - t0;
    assert.equal(res.text, '极速返回结果');
    assert.ok(elapsedMs < 100, `Expected immediate resolve before 120ms terminate, got ${elapsedMs}ms`);
    assert.equal(terminateFinishedCount, 0);
    assert.equal(spawnedArgs.some((a) => a.includes('--mode')), false);

    // 启动第二个 standby 并在丢弃过程中立刻调用 dispose，验证不会遗漏在途后台清理
    const w3 = manager.prewarmOneShotStandby({ force: true });
    assert.equal(w3.warmed, true);
    void manager.discardStandbyIfUnused();
    await manager.dispose();

    assert.equal(terminateFinishedCount, 2);
    assert.equal(ledger.listAll().length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('clean 返回 0 但输出 Skipped/locked 或 .db 仍存在时保留账本，解锁重试后再彻底清理 brain 与衍生文件', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-clean-lock-'));
  try {
    const cliDataDir = join(dir, 'antigravity-cli');
    const cid = '11111111-2222-4333-8444-555555555555';
    const otherCid = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

    const convsDir = join(cliDataDir, 'conversations');
    const brainDir = join(cliDataDir, 'brain', cid, '.system_generated', 'logs');
    const otherBrainDir = join(cliDataDir, 'brain', otherCid, '.system_generated', 'logs');
    const presenceDir = join(cliDataDir, 'presence');
    const annotationsDir = join(cliDataDir, 'annotations');
    const implicitDir = join(cliDataDir, 'implicit');
    for (const p of [convsDir, brainDir, otherBrainDir, presenceDir, annotationsDir, implicitDir]) {
      mkdirSync(p, { recursive: true });
    }
    const convDb = join(convsDir, `${cid}.db`);
    writeFileSync(convDb, 'fake-db');
    writeFileSync(join(brainDir, 'transcript.jsonl'), '{"text":"ok"}\n');
    writeFileSync(join(otherBrainDir, 'transcript.jsonl'), '{"text":"keep"}\n');
    writeFileSync(join(presenceDir, `${cid}.json`), '{}');
    writeFileSync(join(presenceDir, `${otherCid}.json`), '{}');
    writeFileSync(join(annotationsDir, `${cid}.pbtxt`), '');
    writeFileSync(join(implicitDir, `${cid}-meta.json`), '{}');

    const ledger = new SessionLedger({
      ledgerFile: join(dir, 'ledger.json'),
      lockFile: join(dir, 'ledger.lock'),
    });
    ledger.markActive(cid, 99999999, 'predict');
    ledger.markPendingClean(cid);

    let cleanAttempt = 0;
    const manager = new HeliumInferenceManager({
      workerCwd: join(dir, 'cwd'),
      cliDataDir,
      ledger,
      spawnAgyFn: (_args, opts) => {
        assert.equal(opts.task, 'clean');
        cleanAttempt += 1;
        const c = new EventEmitter();
        c.stdout = new PassThrough();
        c.stderr = new PassThrough();
        c.stdin = new PassThrough();
        setImmediate(() => {
          if (cleanAttempt === 1) {
            c.stdout.write('No conversations matched.\nSkipped 1 conversation(s) locked or marked active in summaries.\n');
            c.exitCode = 0;
            c.emit('exit', 0);
          } else if (cleanAttempt === 2) {
            // 退出 0 且无 skipped 文案，但 .db 仍未删掉
            c.stdout.write('Deleted 1 conversation.\n');
            c.exitCode = 0;
            c.emit('exit', 0);
          } else {
            rmSync(convDb, { force: true });
            c.stdout.write('Deleted 1 conversation.\n');
            c.exitCode = 0;
            c.emit('exit', 0);
          }
        });
        return c;
      },
      terminateFn: async () => {},
    });

    // 第 1 次：被锁跳过，必须保留账本且不删 brain
    await manager.drainCleanQueue();
    assert.equal(ledger.listAll().length, 1);
    assert.equal(existsSync(join(cliDataDir, 'brain', cid)), true);

    // 第 2 次：.db 仍在，必须保留账本且不删 brain
    await manager.drainCleanQueue();
    assert.equal(ledger.listAll().length, 1);
    assert.equal(existsSync(join(cliDataDir, 'brain', cid)), true);

    // 第 3 次：.db 已删，同步清掉 brain 与衍生文件并移出账本
    await manager.drainCleanQueue();
    assert.equal(ledger.listAll().length, 0);
    assert.equal(existsSync(join(cliDataDir, 'brain', cid)), false);
    assert.equal(existsSync(join(presenceDir, `${cid}.json`)), false);
    assert.equal(existsSync(join(annotationsDir, `${cid}.pbtxt`)), false);
    assert.equal(existsSync(join(implicitDir, `${cid}-meta.json`)), false);

    // 其他会话与文件完好无损
    assert.equal(existsSync(join(cliDataDir, 'brain', otherCid)), true);
    assert.equal(existsSync(join(presenceDir, `${otherCid}.json`)), true);

    await manager.dispose();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('sweepOrphanComposerBrainDirs 仅清理无 .db 且含插件指纹的孤儿脑目录，保护用户与活跃会话', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cp-sweep-'));
  try {
    const cliDataDir = join(dir, 'antigravity-cli');
    const convsDir = join(cliDataDir, 'conversations');
    mkdirSync(convsDir, { recursive: true });

    const orphanPredict = '10000000-0000-4000-8000-000000000001';
    const orphanPolish = '10000000-0000-4000-8000-000000000002';
    const activePredict = '10000000-0000-4000-8000-000000000003';
    const withDbPredict = '10000000-0000-4000-8000-000000000004';
    const userNormal = '10000000-0000-4000-8000-000000000005';

    const seed = (cid, text, hasDb = false) => {
      const logDir = join(cliDataDir, 'brain', cid, '.system_generated', 'logs');
      mkdirSync(logDir, { recursive: true });
      writeFileSync(join(logDir, 'transcript.jsonl'), JSON.stringify({ content: text }) + '\n');
      if (hasDb) writeFileSync(join(convsDir, `${cid}.db`), 'db');
    };

    seed(orphanPredict, '你是 Antigravity 对话输入框的下一步意图预测器。严禁调用任何工具。');
    seed(orphanPolish, '将下方口语草稿改写为清晰、精炼、可直接执行的中文指令。');
    seed(activePredict, '你是 Antigravity 对话输入框的下一步意图预测器。');
    seed(withDbPredict, '你是 Antigravity 对话输入框的下一步意图预测器。', true);
    seed(userNormal, '帮我写一个普通的排序函数');

    const res = sweepOrphanComposerBrainDirs({
      cliDataDir,
      activeConversationIds: new Set([activePredict]),
    });

    assert.equal(res.removed, 2);
    assert.equal(res.failed, 0);
    assert.equal(existsSync(join(cliDataDir, 'brain', orphanPredict)), false);
    assert.equal(existsSync(join(cliDataDir, 'brain', orphanPolish)), false);
    assert.equal(existsSync(join(cliDataDir, 'brain', activePredict)), true);
    assert.equal(existsSync(join(cliDataDir, 'brain', withDbPredict)), true);
    assert.equal(existsSync(join(cliDataDir, 'brain', userNormal)), true);

    // 非 UUID 输入安全跳过
    assert.equal(purgeCliConversationArtifacts('../escape', { cliDataDir }), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
