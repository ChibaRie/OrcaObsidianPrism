// SPDX-License-Identifier: GPL-3.0-only
// Orca Obsidian Prism — 本地 365 天每日 Token 用量热力图引擎（零上传、仅本地统计）
// Adapted from XiGuaOhh/codex-prism src/runtime/composer-controls.js (GPL-3.0-only).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.__orcaPrismUsageHeatmap = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const STORAGE_KEY = 'orca-prism:heatmap-v1';
  const PREFS_KEY = 'orca-prism:heatmap-prefs-v1';
  const RANGES = Object.freeze(['7', '30', 'all']);
  const MAX_DAYS = 365;

  function dayKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function dayOffset(offsetDays, base = new Date()) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetDays, 12, 0, 0);
    return d;
  }

  function pruneDays(days, now = new Date()) {
    const cutoff = dayKey(dayOffset(-(MAX_DAYS - 1), now));
    const next = Object.create(null);
    if (!days || typeof days !== 'object') return next;
    for (const [k, v] of Object.entries(days)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || k < cutoff) continue;
      if (!Array.isArray(v)) continue;
      const tokens = Math.max(0, Math.round(Number(v[0]) || 0));
      const sessions = Math.max(0, Math.round(Number(v[1]) || 0));
      if (tokens > 0 || sessions > 0) next[k] = [tokens, sessions];
    }
    return next;
  }

  function summarizeHeatmap(days, range = 'all', now = new Date()) {
    const span = range === '7' ? 7 : range === '30' ? 30 : MAX_DAYS;
    let totalTokens = 0;
    let activeDays = 0;
    let totalSessions = 0;
    let peakTokens = 1;
    for (let age = 0; age < span; age += 1) {
      const key = dayKey(dayOffset(-age, now));
      const pair = days?.[key];
      if (!pair) continue;
      const t = Number(pair[0]) || 0;
      const s = Number(pair[1]) || 0;
      if (t > 0 || s > 0) {
        totalTokens += t;
        totalSessions += s;
        activeDays += 1;
        if (t > peakTokens) peakTokens = t;
      }
    }
    return { totalTokens, activeDays, totalSessions, peakTokens, span };
  }

  function createHeatmapStore({ storage = typeof localStorage !== 'undefined' ? localStorage : null, onChange = null } = {}) {
    const readJson = (key, fallback) => {
      if (!storage) return fallback;
      try {
        const raw = storage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    };
    const writeJson = (key, val) => {
      if (!storage) return;
      try {
        storage.setItem(key, JSON.stringify(val));
      } catch {}
    };

    const rawPrefs = readJson(PREFS_KEY, {});
    let prefs = {
      enabled: rawPrefs?.enabled === true,
      show: rawPrefs?.show !== false,
      range: RANGES.includes(rawPrefs?.range) ? rawPrefs.range : 'all',
    };
    let days = pruneDays(readJson(STORAGE_KEY, {}));
    const seenToday = new Map(); // sessionKey -> { day, lastTotal }

    function savePrefs() {
      writeJson(PREFS_KEY, prefs);
    }
    function saveDays() {
      days = pruneDays(days);
      writeJson(STORAGE_KEY, days);
    }

    function change(patch = {}, clear = false) {
      if (clear) {
        days = Object.create(null);
        seenToday.clear();
        saveDays();
      }
      if (patch && typeof patch === 'object') {
        if (typeof patch.enabled === 'boolean') prefs.enabled = patch.enabled;
        if (typeof patch.show === 'boolean') prefs.show = patch.show;
        if (RANGES.includes(patch.range)) prefs.range = patch.range;
        savePrefs();
      }
      onChange?.();
    }

    function observeUsage(sessionKey, cumulativeTokens, now = new Date()) {
      if (!prefs.enabled) return false;
      const key = String(sessionKey || '').trim();
      const total = Math.round(Number(cumulativeTokens));
      if (!key || !Number.isFinite(total) || total <= 0) return false;

      const today = dayKey(now);
      const prev = seenToday.get(key);
      let delta = 0;
      let addSession = 0;

      if (!prev) {
        seenToday.set(key, { day: today, lastTotal: total });
        // 首次观测到某会话时只建立基线，避免把历史会话旧 token 误算成今天新增
        return false;
      }
      if (prev.day !== today) {
        prev.day = today;
        prev.lastTotal = total;
        return false;
      }
      if (total > prev.lastTotal) {
        delta = total - prev.lastTotal;
        addSession = prev.counted ? 0 : 1;
        prev.counted = true;
        prev.lastTotal = total;
      } else if (total < prev.lastTotal) {
        // 会话重置 / compact 后重置基线
        prev.lastTotal = total;
        return false;
      } else {
        return false;
      }

      if (delta <= 0) return false;
      const pair = days[today] || [0, 0];
      days[today] = [pair[0] + delta, pair[1] + addSession];
      saveDays();
      onChange?.();
      return true;
    }

    return {
      get prefs() {
        return { ...prefs };
      },
      get days() {
        return days;
      },
      change,
      observeUsage,
      summarize(now = new Date()) {
        return summarizeHeatmap(days, prefs.range, now);
      },
    };
  }

  function renderHeatmapWidget(store, { doc = document, lang = 'zh-CN', compact = false } = {}) {
    const cn = lang !== 'en';
    const locale = cn ? 'zh-CN' : 'en-US';
    const tr = (zh, en) => (cn ? zh : en);
    const format = new Intl.NumberFormat(locale);
    const compactFmt = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 2 });
    const dateFmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' });

    const el = (tag, cls, ...children) => {
      const n = doc.createElement(tag);
      if (cls) n.className = cls;
      for (const c of children) if (c != null && c !== false) n.append(c);
      return n;
    };

    const now = new Date();
    const today = dayKey(now);
    const prefs = store.prefs;
    const days = store.days;
    const stats = store.summarize(now);

    const head = el('div', 'op-heat-head');
    const metric = (lbl, val) => el('div', 'op-heat-metric', el('span', '', lbl), el('strong', '', val));
    const totalText = stats.totalTokens >= 1_000_000 ? compactFmt.format(stats.totalTokens) : format.format(stats.totalTokens);
    head.append(
      metric(tr('Token 用量', 'Tokens'), totalText),
      metric(tr('活跃天数', 'Active days'), format.format(stats.activeDays)),
      metric(tr('会话次数', 'Sessions'), format.format(stats.totalSessions)),
    );

    const rangeBar = el('div', 'segments op-heat-ranges');
    for (const [rKey, rLbl] of [
      ['7', tr('7天', '7d')],
      ['30', tr('30天', '30d')],
      ['all', tr('全部', 'All')],
    ]) {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'segment';
      b.textContent = rLbl;
      b.setAttribute('aria-pressed', String(prefs.range === rKey));
      b.onclick = () => store.change({ range: rKey });
      rangeBar.append(b);
    }

    const weeks = compact ? 20 : 53;
    const totalCells = weeks * 7;
    const weekday = (now.getDay() + 6) % 7;
    const grid = el('div', 'op-heat-grid');
    grid.style.setProperty('--op-heat-cols', String(weeks));
    const readout = el('div', 'op-heat-readout');

    const defaultSummary = () =>
      days[today]
        ? `${tr('今天', 'Today')} · ${format.format(days[today][0])} tokens`
        : tr('开启后自动统计新增 Token 用量', 'Counts new token usage while enabled');
    readout.textContent = defaultSummary();

    for (let pos = 0; pos < totalCells; pos += 1) {
      const age = totalCells - 1 - (6 - weekday) - pos;
      if (age < 0 || age >= MAX_DAYS) {
        grid.append(el('span', 'op-heat-cell op-heat-empty'));
        continue;
      }
      const d = dayOffset(-age, now);
      const dk = dayKey(d);
      const val = days[dk]?.[0] || 0;
      const level = age >= stats.span ? 'off' : val ? Math.min(4, Math.ceil(4 * Math.sqrt(val / stats.peakTokens))) : 0;
      const cell = el('span', 'op-heat-cell');
      cell.dataset.day = dk;
      cell.dataset.level = String(level);
      const desc = `${dateFmt.format(d)} · ${format.format(val)} tokens`;
      cell.title = desc;
      cell.setAttribute('aria-label', desc);
      cell.onpointerenter = () => {
        readout.textContent = desc;
      };
      grid.append(cell);
    }
    grid.onpointerleave = () => {
      readout.textContent = defaultSummary();
    };

    const legend = el('div', 'op-heat-legend', el('span', '', tr('少', 'Less')));
    for (let lv = 0; lv <= 4; lv += 1) {
      const sw = el('i', 'op-heat-cell');
      sw.dataset.level = String(lv);
      legend.append(sw);
    }
    legend.append(el('span', '', tr('多', 'More')));

    return el(
      'div',
      'op-heat-widget',
      head,
      rangeBar,
      el('div', 'op-heat-scroll', grid),
      el('div', 'op-heat-foot', readout, legend),
    );
  }

  return {
    STORAGE_KEY,
    PREFS_KEY,
    RANGES,
    MAX_DAYS,
    dayKey,
    dayOffset,
    pruneDays,
    summarizeHeatmap,
    createHeatmapStore,
    renderHeatmapWidget,
  };
});
