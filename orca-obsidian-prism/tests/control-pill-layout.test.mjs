import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import '../src/control-pill-layout.js';

const layout = globalThis.__orcaPrismControlPillLayout;

function assertNoOverlap(pillLeft, pillRight, obstacle, minGap = 0) {
  const separated = pillRight + minGap <= obstacle.left + 0.3 || pillLeft - minGap >= obstacle.right - 0.3;
  assert.equal(
    separated,
    true,
    `胶囊 [${pillLeft}, ${pillRight}] 与障碍 [${obstacle.left}, ${obstacle.right}] 重叠（要求间距 >= ${minGap}）`
  );
}

test('Issue #1 实测复现（Windows WCO + 右侧边栏展开，1558px）：避让切换右侧边栏、窗格操作与窗口按钮', () => {
  const vw = 1558;
  const pillW = 68.8;
  const rightToggle = { left: 1394.6, right: 1426.6 };
  const stripActions = { left: 1264.6, right: 1296.6 };

  const res = layout.computeControlPillLayout({
    viewportWidth: vw,
    headerHeight: 36,
    pillWidth: pillW,
    pillHeight: 26,
    rightWindowInset: 124,
    rightObstacles: [rightToggle, stripActions],
    leftBound: 266,
  });

  const pillRight = vw - res.right;
  const pillLeft = pillRight - pillW;

  assert.equal(res.mode, 'anchored');
  assert.equal(res.top, 5);
  assert.equal(res.panelRight, 0);
  assert.equal(res.right, 171.4);
  assertNoOverlap(pillLeft, pillRight, rightToggle, 8);
  assertNoOverlap(pillLeft, pillRight, stripActions, 8);
  assertNoOverlap(pillLeft, pillRight, { left: vw - 124, right: vw }, 8);
});

test('右侧边栏收起态（切换右侧边栏紧贴窗格操作）：自动越过整组右侧按钮，绝不盖住窗格操作', () => {
  const vw = 1558;
  const pillW = 68.8;
  const rightToggle = { left: 1388, right: 1420 };
  const stripActions = { left: 1352, right: 1384 };

  const res = layout.computeControlPillLayout({
    viewportWidth: vw,
    headerHeight: 36,
    pillWidth: pillW,
    pillHeight: 26,
    rightWindowInset: 124,
    rightObstacles: [rightToggle, stripActions],
    leftBound: 266,
  });

  const pillRight = vw - res.right;
  const pillLeft = pillRight - pillW;

  assert.equal(res.mode, 'anchored');
  assert.equal(res.right, 214);
  assertNoOverlap(pillLeft, pillRight, rightToggle, 8);
  assertNoOverlap(pillLeft, pillRight, stripActions, 8);
});

test('右侧边栏拖窄（与窗格操作间距不足以容纳胶囊）：自动跳至窗格操作左侧', () => {
  const vw = 1558;
  const pillW = 68.8;
  const rightToggle = { left: 1394.6, right: 1426.6 };
  const stripActions = { left: 1318, right: 1350 };

  const res = layout.computeControlPillLayout({
    viewportWidth: vw,
    headerHeight: 36,
    pillWidth: pillW,
    pillHeight: 26,
    rightWindowInset: 124,
    rightObstacles: [rightToggle, stripActions],
    leftBound: 266,
  });

  const pillRight = vw - res.right;
  const pillLeft = pillRight - pillW;

  assert.equal(res.mode, 'anchored');
  assert.equal(res.right, 248);
  assertNoOverlap(pillLeft, pillRight, rightToggle, 8);
  assertNoOverlap(pillLeft, pillRight, stripActions, 8);
});

test('不同 DPI / 100% 缩放与 macOS 左侧交通灯布局均自适应贴合', () => {
  // Windows 100% 缩放（窗口按钮 138px）
  const win100 = layout.computeControlPillLayout({
    viewportWidth: 1558,
    headerHeight: 36,
    pillWidth: 69,
    rightWindowInset: 138,
    rightObstacles: [{ left: 1380, right: 1412 }],
  });
  assert.equal(win100.mode, 'anchored');
  assert.equal(win100.right, 186);

  // macOS：左侧交通灯 78px，右侧留白 0px
  const mac = layout.computeControlPillLayout({
    viewportWidth: 1440,
    headerHeight: 36,
    pillWidth: 69,
    leftWindowInset: 78,
    rightWindowInset: 0,
    rightObstacles: [{ left: 1400, right: 1432 }],
  });
  assert.equal(mac.mode, 'anchored');
  assert.equal(mac.right, 48);

  // 设置页：无右侧标题栏按钮，仅存在 Windows 窗口控制区
  const settings = layout.computeControlPillLayout({
    viewportWidth: 1558,
    headerHeight: 36,
    pillWidth: 69,
    rightWindowInset: 124,
    rightObstacles: [],
  });
  assert.equal(settings.mode, 'inset');
  assert.equal(settings.right, 132);
});

test('无标题栏元数据时回退默认位置，窄窗时自动修正展开面板避免越出左边界', () => {
  const fb = layout.computeControlPillLayout({ viewportWidth: 1280 });
  assert.equal(fb.mode, 'fallback');
  assert.equal(fb.right, 148);
  assert.equal(fb.panelRight, 0);

  // 窄窗 460px，胶囊位于右侧按钮左侧（right ≈ 214），318px 面板若 right:0 会从 246 - 318 = -72 越界
  const narrow = layout.computeControlPillLayout({
    viewportWidth: 460,
    headerHeight: 36,
    pillWidth: 69,
    panelWidth: 318,
    rightWindowInset: 124,
    rightObstacles: [
      { left: 290, right: 322 },
      { left: 254, right: 286 },
    ],
  });
  const panelRightX = 460 - narrow.right - narrow.panelRight;
  const panelLeftX = panelRightX - 318;
  assert.ok(panelLeftX >= 8 - 0.3, `面板左边界不得溢出视口：${panelLeftX}`);
  assert.ok(panelRightX <= 460 - 8 + 0.3, `面板右边界不得溢出视口：${panelRightX}`);
  assert.ok(narrow.panelRight < 0, '窄窗应生成负 panelRight 将面板向右拉回视口内');
});

test('DOM 指标采集严格过滤被聊天滚动区 overflow:hidden 裁切的按钮与标签页内部按钮', () => {
  function makeEl({
    id = '',
    className = '',
    attrs = {},
    rect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 },
    style = {},
    parent = null,
    docRef = null,
  } = {}) {
    const el = {
      id,
      className,
      isConnected: true,
      parentElement: parent,
      ownerDocument: docRef,
      children: [],
      _attrs: { ...attrs },
      _rect: rect,
      _style: {
        display: 'flex',
        visibility: 'visible',
        opacity: '1',
        pointerEvents: 'auto',
        overflow: 'visible',
        overflowX: 'visible',
        overflowY: 'visible',
        ...style,
      },
      getAttribute(name) {
        return name in this._attrs ? this._attrs[name] : null;
      },
      getBoundingClientRect() {
        return this._rect;
      },
      contains(other) {
        let cur = other;
        while (cur) {
          if (cur === this) return true;
          cur = cur.parentElement;
        }
        return false;
      },
      closest(sel) {
        const parts = sel.split(',').map((s) => s.trim());
        let cur = this;
        while (cur) {
          for (const p of parts) {
            if (p.startsWith('#') && cur.id === p.slice(1)) return cur;
            if (p.startsWith('.') && String(cur.className || '').split(/\s+/).includes(p.slice(1))) return cur;
            if (p === '[role="tab"]' && cur.getAttribute?.('role') === 'tab') return cur;
            const m = /^\[class\*="([^"]+)"\]$/.exec(p);
            if (m && String(cur.className || '').includes(m[1])) return cur;
          }
          cur = cur.parentElement;
        }
        return null;
      },
      querySelector(sel) {
        if (sel === ':scope > .min-w-0.flex-1') {
          return this.children.find((c) => c.className.includes('min-w-0') && c.className.includes('flex-1')) || null;
        }
        return null;
      },
      querySelectorAll(sel) {
        const out = [];
        const walk = (node) => {
          for (const ch of node.children || []) {
            if (sel.includes('button') && ch._attrs._tag === 'BUTTON') out.push(ch);
            walk(ch);
          }
        };
        walk(this);
        return out;
      },
    };
    if (parent) parent.children.push(el);
    return el;
  }

  const doc = { documentElement: null, body: null };
  doc.documentElement = makeEl({
    docRef: doc,
    style: {
      getPropertyValue(name) {
        return name === '--app-header-height' ? '36px' : '';
      },
    },
  });
  doc.body = makeEl({ docRef: doc });

  // 左侧标题栏
  const leftBar = makeEl({
    className: 'titlebar-left',
    rect: { left: 0, top: 0, right: 278, bottom: 36, width: 278, height: 36 },
    parent: doc.body,
    docRef: doc,
  });
  const leftToggle = makeEl({
    className: 'sidebar-toggle',
    attrs: { _tag: 'BUTTON', 'aria-label': '切换侧边栏' },
    rect: { left: 69, top: 6, right: 101, bottom: 30, width: 32, height: 24 },
    parent: leftBar,
    docRef: doc,
  });

  // 标签条 + 窗格操作
  const tabStrip = makeEl({
    className: 'tab-strip-row flex',
    rect: { left: 278, top: 4, right: 1296, bottom: 30, width: 1018, height: 26 },
    parent: doc.body,
    docRef: doc,
  });
  const tabScrollCol = makeEl({
    className: 'min-w-0 flex-1 overflow-hidden',
    rect: { left: 278, top: 4, right: 1264, bottom: 30, width: 986, height: 26 },
    style: { overflow: 'hidden', overflowX: 'hidden', overflowY: 'hidden' },
    parent: tabStrip,
    docRef: doc,
  });
  const closeTabBtn = makeEl({
    className: 'tab-close',
    attrs: { _tag: 'BUTTON', 'aria-label': '关闭选项卡 Demo' },
    rect: { left: 900, top: 9, right: 916, bottom: 25, width: 16, height: 16 },
    parent: tabScrollCol,
    docRef: doc,
  });
  const stripActions = makeEl({
    className: 'group/strip-actions flex',
    rect: { left: 1264.6, top: 5.7, right: 1296.6, bottom: 29.7, width: 32, height: 24 },
    parent: tabStrip,
    docRef: doc,
  });
  const paneActionBtn = makeEl({
    className: 'pane-action',
    attrs: { _tag: 'BUTTON', 'aria-label': '窗格操作' },
    rect: { left: 1270.6, top: 5.7, right: 1294.6, bottom: 29.7, width: 24, height: 24 },
    parent: stripActions,
    docRef: doc,
  });

  // 滚动到顶栏 y=9..35 但被聊天视口 overflow:hidden (top=36) 裁切的假按钮
  const chatScrollClip = makeEl({
    className: 'chat-viewport overflow-hidden',
    rect: { left: 278, top: 36, right: 1300, bottom: 906, width: 1022, height: 870 },
    style: { overflow: 'hidden', overflowX: 'hidden', overflowY: 'hidden' },
    parent: doc.body,
    docRef: doc,
  });
  const clippedChatBtn = makeEl({
    className: 'group/tool-line',
    attrs: { _tag: 'BUTTON' },
    rect: { left: 335, top: 9.2, right: 1250.9, bottom: 35.2, width: 915.9, height: 26 },
    parent: chatScrollClip,
    docRef: doc,
  });

  // 右侧边栏顶栏与切换右侧边栏按钮
  const rightHeader = makeEl({
    className: 'right-sidebar-header-inset overflow-hidden',
    rect: { left: 1301.2, top: 0, right: 1558.6, bottom: 36, width: 257.4, height: 36 },
    style: { overflow: 'hidden', overflowX: 'hidden', overflowY: 'hidden' },
    parent: doc.body,
    docRef: doc,
  });
  const rightNoDrag = makeEl({
    className: 'right-sidebar-header-no-drag',
    rect: { left: 1394.6, top: 5.7, right: 1434.6, bottom: 29.7, width: 40, height: 24 },
    parent: rightHeader,
    docRef: doc,
  });
  const rightToggle = makeEl({
    className: 'sidebar-toggle mr-1',
    attrs: { _tag: 'BUTTON', 'aria-label': '切换右侧边栏' },
    rect: { left: 1394.6, top: 5.7, right: 1426.6, bottom: 29.7, width: 32, height: 24 },
    parent: rightNoDrag,
    docRef: doc,
  });

  // Prism 自身按钮（必须被忽略）
  const ctrlRoot = makeEl({ id: 'orca-prism-ctrl-root', parent: doc.body, docRef: doc });
  const ctrlFab = makeEl({
    id: 'orca-prism-ctrl-fab',
    attrs: { _tag: 'BUTTON' },
    rect: { left: 1341.8, top: 5, right: 1410.6, bottom: 31, width: 68.8, height: 26 },
    parent: ctrlRoot,
    docRef: doc,
  });

  const allButtons = [leftToggle, closeTabBtn, paneActionBtn, clippedChatBtn, rightToggle, ctrlFab];
  doc.querySelector = (sel) => {
    if (sel.includes('.titlebar-left')) return leftBar;
    if (sel.includes('.right-sidebar-header-inset')) return rightHeader;
    return null;
  };
  doc.querySelectorAll = (sel) => {
    if (sel === 'button.sidebar-toggle') return [leftToggle, rightToggle];
    if (sel === '.right-sidebar-header-no-drag') return [rightNoDrag];
    if (sel === '.right-sidebar-header-no-drag button' || sel === '.right-sidebar-header-inset button') return [rightToggle];
    if (sel === '[class*="strip-actions"]') return [stripActions];
    if (sel === '[class*="strip-actions"] button') return [paneActionBtn];
    if (sel === 'button, [role="button"]') return allButtons;
    return [];
  };

  const win = {
    innerWidth: 1558,
    navigator: {
      windowControlsOverlay: {
        visible: true,
        getTitlebarAreaRect: () => ({ x: 0, y: 0, width: 1434, height: 35 }),
      },
    },
    getComputedStyle: (el) => ({
      ...el._style,
      getPropertyValue: (name) => el._style.getPropertyValue?.(name) || '',
    }),
  };

  const metrics = layout.collectTitlebarMetrics(doc, win, {
    ignoreRootId: 'orca-prism-ctrl-root',
    ctrlFabEl: ctrlFab,
  });

  assert.equal(metrics.viewportWidth, 1558);
  assert.equal(metrics.headerHeight, 36);
  assert.equal(metrics.rightWindowInset, 124);
  assert.equal(metrics.leftBound, 101);
  assert.equal(
    metrics.rightObstacles.some((o) => Math.abs(o.left - 335) < 1),
    false,
    '被聊天区 overflow:hidden 裁切的按钮绝不能混入标题栏障碍'
  );
  assert.equal(
    metrics.rightObstacles.some((o) => Math.abs(o.left - 900) < 1),
    false,
    '标签条内部的关闭选项卡按钮绝不能混入右侧障碍'
  );
  assert.equal(
    metrics.rightObstacles.some((o) => Math.abs(o.left - 1394.6) < 0.2),
    true,
    '必须采集切换右侧边栏按钮'
  );

  const solved = layout.computeControlPillLayout(metrics);
  assert.equal(solved.mode, 'anchored');
  assert.equal(solved.right, 171.4);
});

test('构建清单与样式契约：control-pill-layout.js 位于 runtime 之前且 CSS 使用动态变量', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../src/bundle-manifest.json', import.meta.url), 'utf8'));
  const idxLayout = manifest.scripts.indexOf('src/control-pill-layout.js');
  const idxRuntime = manifest.scripts.indexOf('src/orca-runtime.js');
  assert.ok(idxLayout >= 0 && idxRuntime > idxLayout, 'control-pill-layout.js 必须先于 orca-runtime.js 注入');

  const css = fs.readFileSync(new URL('../src/orca-prism.css', import.meta.url), 'utf8');
  assert.match(css, /#orca-prism-ctrl-root[\s\S]*?right:\s*var\(--op-ctrl-right,\s*148px\)/);
  assert.match(css, /#orca-prism-ctrl-root[\s\S]*?top:\s*var\(--op-ctrl-top,\s*5px\)/);
  assert.match(css, /#orca-prism-ctrl-panel[\s\S]*?right:\s*var\(--op-ctrl-panel-right,\s*0px\)/);
  assert.match(css, /#orca-prism-ctrl-root\[data-op-dock="rail"\][\s\S]*?left:\s*var\(--op-ctrl-left,\s*6px\)/);
});

test('左侧导航栏停靠锚点：精准对齐图标组下方、短窗自动防撞底组、导航栏隐藏时返回 null 回退顶栏', () => {
  const makeNavDoc = ({ navRect, topRect, bottomRect, display = 'flex' }) => {
    const topGroup = topRect ? { getBoundingClientRect: () => topRect } : null;
    const bottomGroup = bottomRect ? { getBoundingClientRect: () => bottomRect } : null;
    const toolbar = {
      children: [topGroup, bottomGroup].filter(Boolean),
    };
    const nav = {
      isConnected: true,
      getBoundingClientRect: () => navRect,
      querySelector: (sel) => (sel === '[role="toolbar"]' ? toolbar : null),
    };
    return {
      doc: { querySelector: (sel) => (sel.includes('rail') ? nav : null) },
      win: { getComputedStyle: () => ({ display, visibility: 'visible', opacity: '1' }) },
    };
  };

  // 正常左侧 40px 导航栏：6 个图标结束于 y=282，底组始于 y=921
  const normal = makeNavDoc({
    navRect: { left: 0, top: 36, right: 40, bottom: 995, width: 40, height: 959 },
    topRect: { left: 6, top: 44, right: 34, bottom: 282, width: 28, height: 238 },
    bottomRect: { left: 6, top: 921, right: 34, bottom: 991, width: 28, height: 70 },
  });
  const anchor = layout.collectLeftRailAnchor(normal.doc, normal.win);
  assert.deepEqual(anchor, { mode: 'rail', left: 6, top: 296, size: 28 });

  // 极矮窗口：顶部组底部 + gap 若将撞到底部组，自动向上钳位避免重叠
  const shortWin = makeNavDoc({
    navRect: { left: 0, top: 36, right: 40, bottom: 390, width: 40, height: 354 },
    topRect: { left: 6, top: 44, right: 34, bottom: 282, width: 28, height: 238 },
    bottomRect: { left: 6, top: 310, right: 34, bottom: 380, width: 28, height: 70 },
  });
  const clamped = layout.collectLeftRailAnchor(shortWin.doc, shortWin.win);
  assert.ok(clamped && clamped.mode === 'rail');
  assert.ok(clamped.top + clamped.size <= 310 - 10 + 0.1, `短窗不得遮挡底组按钮: top=${clamped.top}`);

  // 导航栏自动隐藏（width=0 或 display:none）：返回 null，交由标题栏兜底
  const hidden = makeNavDoc({
    navRect: { left: 0, top: 36, right: 0, bottom: 995, width: 0, height: 959 },
    topRect: null,
    bottomRect: null,
  });
  assert.equal(layout.collectLeftRailAnchor(hidden.doc, hidden.win), null);
});
