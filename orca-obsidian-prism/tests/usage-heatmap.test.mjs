import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../src/usage-heatmap.js';

const heatmap = globalThis.__orcaPrismUsageHeatmap;

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('用量热力图默认关闭；开启后仅按增量累计当日 Token 与去重会话次，支持 7/30/全部筛选与清空', () => {
  const storage = createMemoryStorage();
  const store = heatmap.createHeatmapStore({ storage });
  const day = new Date(2026, 11, 22, 14, 0, 0);

  assert.equal(store.prefs.enabled, false);
  assert.equal(store.observeUsage('sess-1', 5000, day), false);

  store.change({ enabled: true });
  // 首次观测建立基线不计增量
  assert.equal(store.observeUsage('sess-1', 5000, day), false);
  // 第二次增量 +2500，计 1 次会话
  assert.equal(store.observeUsage('sess-1', 7500, day), true);
  // 同会话再次增量 +1500，不再重复计会话数
  assert.equal(store.observeUsage('sess-1', 9000, day), true);
  // 新会话增量 +3000，会话数 +1
  assert.equal(store.observeUsage('sess-2', 1000, day), false);
  assert.equal(store.observeUsage('sess-2', 4000, day), true);

  const summary = store.summarize(day);
  assert.equal(summary.totalTokens, 7000);
  assert.equal(summary.activeDays, 1);
  assert.equal(summary.totalSessions, 2);

  // 清空记录
  store.change({}, true);
  assert.equal(store.summarize(day).totalTokens, 0);
  assert.equal(store.summarize(day).activeDays, 0);
});

test('超过 365 天的历史日期自动裁剪，保留近 365 天记录', () => {
  const now = new Date(2026, 11, 22, 12, 0, 0);
  const oldKey = heatmap.dayKey(heatmap.dayOffset(-400, now));
  const recentKey = heatmap.dayKey(heatmap.dayOffset(-10, now));
  const pruned = heatmap.pruneDays({ [oldKey]: [9999, 2], [recentKey]: [1200, 1] }, now);
  assert.equal(oldKey in pruned, false);
  assert.deepEqual(pruned[recentKey], [1200, 1]);
});
