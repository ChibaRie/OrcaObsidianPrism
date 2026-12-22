import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { catalog } from '../src/wallpaper-engine/library.mjs';
import { preferenceStore, preferences, restoreRequested } from '../src/wallpaper-engine/preferences.mjs';
import { createEngine, frameReader } from '../src/wallpaper-engine/service.mjs';
import { framePeriod } from '../src/wallpaper-engine/webm.mjs';

const sampleLibrary = [
  { id: '1001', audio: true },
  { id: '1002', audio: false },
];

test('Wallpaper Engine 偏好仅持久化选中项与开关状态，失踪条目绝不自动播放或开启音频', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orca-we-pref-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const store = preferenceStore(root, sampleLibrary);
  assert.deepEqual(store.read(), { uid: '1001', on: false, mode: 'eco', audible: false });
  assert.equal(restoreRequested(root), false);

  const saved = { uid: '1001', mode: 'live', audible: true, on: true };
  assert.equal(store.save({ ...saved, file: 'secret-path', thumb: 'ignored' }), true);
  assert.deepEqual(store.read(), saved);
  assert.equal(restoreRequested(root), true);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, 'wallpaper-engine.json'), 'utf8')), saved);

  // 非法条目拒绝保存
  assert.equal(store.save({ ...saved, uid: 'unknown' }), false);
  assert.equal(store.save({ ...saved, mode: 'fast' }), false);

  // 条目缺失时降级关闭且静音
  assert.deepEqual(preferences({ uid: 'missing', mode: 'live', audible: true, on: true }, sampleLibrary), {
    uid: '1001',
    on: false,
    mode: 'live',
    audible: false,
  });
  assert.equal(preferences({ uid: '1002', mode: 'eco', audible: true, on: true }, sampleLibrary).audible, false);
});

test('Windows 场景帧管道读取器正确处理任意拆包与非法帧长拦截', () => {
  const packets = [Buffer.from('frame-a'), Buffer.alloc(65537, 0x42), Buffer.from('frame-z')];
  const stream = Buffer.concat(
    packets.flatMap((p) => {
      const len = Buffer.alloc(4);
      len.writeUInt32LE(p.length);
      return [len, p];
    }),
  );
  for (const step of [3, 1024, stream.length]) {
    const read = frameReader();
    const out = [];
    for (let i = 0; i < stream.length; i += step) {
      read(stream.subarray(i, i + step), (f) => out.push(f));
    }
    assert.deepEqual(out, packets);
  }
  for (const bad of [0, 1, 4_000_001]) {
    const len = Buffer.alloc(4);
    len.writeUInt32LE(bad);
    assert.throws(() => frameReader()(len, () => {}), /Invalid frame length/);
  }
});

test('未安装或无有效壁纸时按需扫描仅触发一次，绝不产生后台轮询或配置文件残留', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orca-we-absent-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  let scans = 0;
  let evals = 0;
  const entry = {
    ready: true,
    session: {
      closed: false,
      evaluate() {
        evals += 1;
      },
    },
  };
  const engine = createEngine(root, {
    platform: 'win32',
    scan: async () => {
      scans += 1;
      return [];
    },
  });
  engine.attach(entry);
  assert.equal(scans, 0);
  await engine.open(entry);
  await engine.open(entry);
  await engine.stop();
  assert.equal(scans, 1);
  assert.equal(evals, 0);
  assert.deepEqual(fs.readdirSync(root), []);
});

test('Steam 库路径校验：缺失 wallpaper64.exe 抛出不可用，跳过损坏或不兼容项目', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orca-we-lib-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  let thumbCalls = 0;
  const deps = {
    getSteam: async () => root,
    previews: async () => {
      thumbCalls += 1;
      return [];
    },
  };
  await assert.rejects(catalog(root, undefined, deps), /unavailable/);

  const base = path.join(root, 'steamapps');
  const install = path.join(base, 'common', 'wallpaper_engine');
  fs.mkdirSync(install, { recursive: true });
  fs.writeFileSync(path.join(install, 'wallpaper64.exe'), '');
  assert.deepEqual(await catalog(root, undefined, deps), []);

  const broken = path.join(base, 'workshop', 'content', '431960', '99999');
  fs.mkdirSync(broken, { recursive: true });
  fs.writeFileSync(path.join(broken, 'project.json'), '{"type":"video","file":"missing.mp4"}');
  assert.deepEqual(await catalog(root, undefined, deps), []);
  assert.equal(thumbCalls, 0);
});

test('WebM VP9+Opus 默认帧周期解析（大文件流式窗口快路径）', () => {
  const header = Buffer.concat([
    Buffer.from('A_OPUS...V_VP9'),
    Buffer.from([0x23, 0xe3, 0x83, 0x84, 0x00, 0xfe, 0x50, 0x2a]), // ~16.67ms (60fps)
  ]);
  const period = framePeriod(header, 300 * 1024 * 1024);
  assert.ok(period > 0.016 && period < 0.017, `应解析出 ~1/60s 帧周期，实际: ${period}`);
  assert.equal(framePeriod(header, 10 * 1024 * 1024), 0, '小于 256MB 的文件应走原生播放');
});

test('服务 stop() 清理已见会话标记，支持热重载后自动重新挂接 Wallpaper Engine', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orca-we-reattach-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'wallpaper-engine.json'), JSON.stringify({ on: true, mode: 'eco', uid: 'item-1' }));

  let scans = 0;
  const eng = createEngine(root, {
    platform: 'win32',
    scan: async () => {
      scans += 1;
      return [{ id: 'item-1', title: 'Test', kind: 'video', file: 'demo.mp4', audio: false }];
    },
    isRunning: async () => false,
  });

  let readCalls = 0;
  const entry = {
    ready: true,
    session: {
      closed: false,
      evaluate: async (expr) => {
        if (expr.includes('__orcaPrismEnginePanel?.read')) {
          readCalls += 1;
          // 保持挂起直至 stop() 中止，验证 stop() 后重新 attach 会再次扫描并挂载
          await new Promise((r) => setTimeout(r, 80));
          return { revision: 0, on: false, available: true, mode: 'eco', uid: 'item-1', audible: false };
        }
        return true;
      },
    },
  };

  eng.attach(entry);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(scans, 1);
  await eng.stop();

  // 热重载后再次对同一 entry 调用 attach()，应能顺利重新进入扫描与挂载
  eng.attach(entry);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(scans, 2);
  assert.ok(readCalls >= 1);
  await eng.stop();
});

test('旧会话意外断开后手动调用 open() 可清理失效 owner 并重新挂载新会话', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orca-we-stale-owner-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  let scans = 0;
  let releaseFirstScan;
  const firstScanGate = new Promise((resolve) => {
    releaseFirstScan = resolve;
  });
  const eng = createEngine(root, {
    platform: 'win32',
    scan: async (_root, signal) => {
      scans += 1;
      if (scans === 1) {
        await Promise.race([
          firstScanGate,
          new Promise((resolve) => signal?.addEventListener('abort', resolve, { once: true })),
        ]);
        return [];
      }
      return [{ id: 'item-2', title: 'Recovered', kind: 'video', file: 'demo.mp4', audio: false }];
    },
    isRunning: async () => false,
  });

  const staleEntry = {
    ready: true,
    session: { closed: false, evaluate: async () => true },
  };
  eng.open(staleEntry);
  assert.equal(scans, 1);

  // 模拟旧会话已断开但原扫描尚未退出
  staleEntry.session.closed = true;
  const freshEntry = {
    ready: true,
    session: {
      closed: false,
      evaluate: async (expr) => {
        if (expr.includes('__orcaPrismEnginePanel?.read')) {
          await new Promise((r) => setTimeout(r, 40));
          return { revision: 0, on: false, available: true, mode: 'eco', uid: 'item-2', audible: false };
        }
        return true;
      },
    },
  };
  eng.open(freshEntry);
  releaseFirstScan();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(scans, 2, '失效 owner 被清理后，新会话手动 open() 应重新触发扫描');
  await eng.stop();
});
