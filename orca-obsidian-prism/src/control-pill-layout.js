// ============================================================================
// Orca Obsidian Prism — 顶部标题栏 Prism 控制胶囊动态避让布局引擎（Node / 浏览器共用）
// 职责：
//   1. 读取 Window Controls Overlay / 自定义窗口控制区 / CSS 变量与标题栏右侧真实交互按钮；
//   2. 严格排除主对话滚动区被裁剪到顶栏高度内的元素，防止误判；
//   3. 按从右向左的区间避让算法，自动将 #orca-prism-ctrl-root 定位到不遮挡「切换右侧边栏」「窗格操作」
//      与系统最小化/最大化/关闭按钮的可用空位，同时保证展开后的设置面板不溢出视口左右边界。
// ============================================================================
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.__orcaPrismControlPillLayout = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const DEFAULT_RIGHT = 148;
  const DEFAULT_TOP = 5;
  const DEFAULT_HEADER_HEIGHT = 36;
  const DEFAULT_PILL_WIDTH = 69;
  const DEFAULT_PILL_HEIGHT = 26;
  const DEFAULT_PANEL_WIDTH = 318;
  const DEFAULT_GAP = 8;
  const DEFAULT_EDGE_MARGIN = 8;
  const OVERLAP_EPSILON = 0.25;

  function roundTenth(v) {
    return Math.round(v * 10) / 10;
  }

  function parsePx(raw) {
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = Number.parseFloat(trimmed);
    return Number.isFinite(n) ? n : null;
  }

  /**
   * 纯几何布局求解器：根据视口、标题栏窗口控制留白与右侧按钮区间，计算 Prism 胶囊与面板位置
   */
  function computeControlPillLayout({
    viewportWidth,
    headerHeight = DEFAULT_HEADER_HEIGHT,
    pillWidth = DEFAULT_PILL_WIDTH,
    pillHeight = DEFAULT_PILL_HEIGHT,
    panelWidth = DEFAULT_PANEL_WIDTH,
    rightWindowInset = null,
    leftWindowInset = 0,
    rightObstacles = [],
    leftBound = 0,
    gap = DEFAULT_GAP,
    edgeMargin = DEFAULT_EDGE_MARGIN,
    fallbackRight = DEFAULT_RIGHT,
  } = {}) {
    const vw = Number(viewportWidth);
    if (!Number.isFinite(vw) || vw <= 0) {
      return {
        right: fallbackRight,
        top: DEFAULT_TOP,
        panelRight: 0,
        mode: 'fallback',
      };
    }

    const hh =
      Number.isFinite(Number(headerHeight)) && Number(headerHeight) >= 20 && Number(headerHeight) <= 80
        ? Number(headerHeight)
        : DEFAULT_HEADER_HEIGHT;
    const pw =
      Number.isFinite(Number(pillWidth)) && Number(pillWidth) >= 24 && Number(pillWidth) <= 300
        ? Number(pillWidth)
        : DEFAULT_PILL_WIDTH;
    const ph =
      Number.isFinite(Number(pillHeight)) && Number(pillHeight) >= 16 && Number(pillHeight) <= 60
        ? Number(pillHeight)
        : DEFAULT_PILL_HEIGHT;
    const panelW =
      Number.isFinite(Number(panelWidth)) && Number(panelWidth) >= 180 && Number(panelWidth) <= 600
        ? Number(panelWidth)
        : DEFAULT_PANEL_WIDTH;
    const safeGap = Number.isFinite(Number(gap)) && Number(gap) >= 0 ? Number(gap) : DEFAULT_GAP;
    const safeEdge = Number.isFinite(Number(edgeMargin)) && Number(edgeMargin) >= 0 ? Number(edgeMargin) : DEFAULT_EDGE_MARGIN;
    const top = Math.max(2, Math.round((hh - ph) / 2));

    const obstacles = [];
    if (Array.isArray(rightObstacles)) {
      for (let i = 0; i < rightObstacles.length; i += 1) {
        const o = rightObstacles[i];
        if (!o) continue;
        const l = Number(o.left);
        const r = Number(o.right);
        if (!Number.isFinite(l) || !Number.isFinite(r) || r <= l) continue;
        const cl = Math.max(0, Math.min(vw, l));
        const cr = Math.max(0, Math.min(vw, r));
        if (cr - cl >= 4) obstacles.push({ left: cl, right: cr });
      }
    }

    const hasRightInset = rightWindowInset !== null && rightWindowInset !== undefined && Number.isFinite(Number(rightWindowInset)) && Number(rightWindowInset) >= 0;
    if (!hasRightInset && obstacles.length === 0) {
      const clampedFallback = Math.min(Math.max(safeEdge, fallbackRight), Math.max(safeEdge, vw - pw - safeEdge));
      return {
        right: roundTenth(clampedFallback),
        top,
        panelRight: computePanelRightOffset(vw, clampedFallback, panelW, safeEdge),
        mode: 'fallback',
      };
    }

    const safeRightInset = hasRightInset ? Math.max(0, Math.min(vw * 0.5, Number(rightWindowInset))) : 0;
    const safeLeftInset =
      Number.isFinite(Number(leftWindowInset)) && Number(leftWindowInset) > 0
        ? Math.min(vw * 0.4, Number(leftWindowInset))
        : 0;
    const safeLeftBound =
      Number.isFinite(Number(leftBound)) && Number(leftBound) > 0
        ? Math.min(vw * 0.45, Number(leftBound))
        : 0;

    const hardMinLeft = Math.max(safeEdge, safeLeftInset > 0 ? safeLeftInset + safeGap : safeEdge);
    const softMinLeft = Math.max(hardMinLeft, safeLeftBound > 0 ? safeLeftBound + safeGap : hardMinLeft);
    const candidateRight = Math.max(hardMinLeft + pw, vw - safeRightInset - safeGap);

    obstacles.sort((a, b) => b.right - a.right);

    let pillRight = candidateRight;
    let shiftedByObstacle = false;
    const maxPasses = obstacles.length + 2;
    for (let pass = 0; pass < maxPasses; pass += 1) {
      const pillLeft = pillRight - pw;
      let nextRight = pillRight;
      for (let i = 0; i < obstacles.length; i += 1) {
        const o = obstacles[i];
        if (o.left < pillRight + safeGap - OVERLAP_EPSILON && o.right > pillLeft - safeGap + OVERLAP_EPSILON) {
          const proposed = o.left - safeGap;
          if (proposed < nextRight) nextRight = proposed;
        }
      }
      if (nextRight >= pillRight - OVERLAP_EPSILON) break;
      if (nextRight - pw < hardMinLeft) {
        // 极端窄窗：绝不越出左侧屏幕或盖住左侧系统交通灯，同时尽量避开右侧窗口按钮
        if (nextRight - pw >= safeEdge && safeLeftInset === 0) {
          pillRight = nextRight;
          shiftedByObstacle = true;
        } else {
          pillRight = Math.min(candidateRight, hardMinLeft + pw);
        }
        break;
      }
      if (nextRight - pw < softMinLeft && pillLeft >= softMinLeft) {
        // 若再向左会侵入左侧标题栏控件区，仅当当前位置会与右侧按钮物理重叠（不含额外间隙）时才继续左移
        let hardCollision = false;
        for (let i = 0; i < obstacles.length; i += 1) {
          const o = obstacles[i];
          if (o.left < pillRight - OVERLAP_EPSILON && o.right > pillLeft + OVERLAP_EPSILON) {
            hardCollision = true;
            break;
          }
        }
        if (!hardCollision) break;
      }
      pillRight = nextRight;
      shiftedByObstacle = true;
    }

    const right = roundTenth(Math.max(safeEdge, vw - pillRight));
    const panelRight = computePanelRightOffset(vw, right, panelW, safeEdge);

    return {
      right,
      top,
      panelRight,
      mode: shiftedByObstacle ? 'anchored' : 'inset',
    };
  }

  /**
   * 计算设置下拉面板的 CSS right 偏移，避免窄窗时面板溢出视口左/右边界
   */
  function computePanelRightOffset(vw, rootRight, panelW, edgeMargin = DEFAULT_EDGE_MARGIN) {
    const panelRightX = vw - rootRight;
    const panelLeftX = panelRightX - panelW;
    if (panelLeftX >= edgeMargin) return 0;
    const neededShiftRight = edgeMargin - panelLeftX;
    const maxShiftRight = Math.max(0, rootRight - edgeMargin);
    const shift = Math.min(neededShiftRight, maxShiftRight);
    return shift > 0.25 ? -roundTenth(shift) : 0;
  }

  /**
   * 检查元素在标题栏带内的真实可见裁剪矩形（自动过滤主对话区滚动到顶栏高度内但被 overflow 裁掉的节点）
   */
  function getVisibleTitlebarRect(el, vw, bandBottom, win, ignoreRootId) {
    if (!el || !el.isConnected) return null;
    if (ignoreRootId && (el.id === ignoreRootId || el.closest?.('#' + ignoreRootId))) return null;
    let cs;
    try {
      cs = win.getComputedStyle(el);
    } catch {
      return null;
    }
    if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) <= 0.05 || cs.pointerEvents === 'none') {
      return null;
    }
    const r = el.getBoundingClientRect?.();
    if (!r || r.width < 4 || r.height < 4) return null;
    if (r.top < -4 || r.bottom > bandBottom + 10) return null;

    let vl = Math.max(0, r.left);
    let vt = Math.max(0, r.top);
    let vr = Math.min(vw, r.right);
    let vb = Math.min(bandBottom, r.bottom);
    if (vr - vl < 4 || vb - vt < 4) return null;

    let cur = el.parentElement;
    for (let depth = 0; cur && cur !== el.ownerDocument?.body && depth < 24; depth += 1, cur = cur.parentElement) {
      let pcs;
      try {
        pcs = win.getComputedStyle(cur);
      } catch {
        break;
      }
      if (!pcs) break;
      if (pcs.display === 'none' || pcs.visibility === 'hidden' || Number(pcs.opacity) <= 0.05) {
        return null;
      }
      const ox = String(pcs.overflowX || pcs.overflow || '');
      const oy = String(pcs.overflowY || pcs.overflow || '');
      const clipX = /(?:hidden|clip|scroll|auto)/.test(ox);
      const clipY = /(?:hidden|clip|scroll|auto)/.test(oy);
      if (clipX || clipY) {
        const cr = cur.getBoundingClientRect?.();
        if (cr) {
          if (clipX) {
            vl = Math.max(vl, cr.left);
            vr = Math.min(vr, cr.right);
          }
          if (clipY) {
            vt = Math.max(vt, cr.top);
            vb = Math.min(vb, cr.bottom);
          }
          if (vr - vl < 4 || vb - vt < 4) return null;
        }
      }
    }

    return { left: vl, right: vr, top: vt, bottom: vb };
  }

  /**
   * 判断按钮是否属于主标签条内部滚动标签（而非右侧操作按钮组）
   */
  function isInsideScrollableTabList(el) {
    if (!el || typeof el.closest !== 'function') return false;
    if (el.closest('[class*="strip-actions"], .right-sidebar-header-inset, .right-sidebar-header-no-drag, .window-controls')) {
      return false;
    }
    if (el.getAttribute?.('role') === 'tab' || el.closest('[role="tab"]')) return true;
    const aria = String(el.getAttribute?.('aria-label') || '');
    if (/^(?:关闭选项卡|close tab|新标签页|new tab)/i.test(aria)) return true;
    const strip = el.closest('[class*="tab-strip"]');
    if (strip) {
      const firstScrollCol = strip.querySelector?.(':scope > .min-w-0.flex-1');
      if (firstScrollCol && firstScrollCol.contains(el)) return true;
    }
    return false;
  }

  /**
   * 从实时 Orca DOM 采集标题栏几何参数（支持 Windows WCO、自定义窗口按钮、macOS 交通灯与右侧栏开关/窗格操作按钮）
   */
  function collectTitlebarMetrics(doc, win, { ignoreRootId = 'orca-prism-ctrl-root', ctrlFabEl = null, ctrlPanelEl = null } = {}) {
    const vw = Number(win?.innerWidth || doc?.documentElement?.clientWidth || 0);
    if (!Number.isFinite(vw) || vw <= 0) {
      return { viewportWidth: 0 };
    }

    let headerHeight = null;
    try {
      const rootVar = parsePx(win.getComputedStyle(doc.documentElement).getPropertyValue('--app-header-height'));
      if (rootVar && rootVar >= 20 && rootVar <= 80) headerHeight = rootVar;
    } catch {}

    let rightWindowInset = null;
    let leftWindowInset = 0;

    // 1. Electron Window Controls Overlay API（最权威，随系统 DPI / 缩放 / 平台实时变化）
    try {
      const wco = win.navigator?.windowControlsOverlay;
      if (wco?.visible && typeof wco.getTitlebarAreaRect === 'function') {
        const wr = wco.getTitlebarAreaRect();
        if (wr && Number.isFinite(wr.width) && wr.width > 0) {
          leftWindowInset = Math.max(0, Number(wr.x) || 0);
          rightWindowInset = Math.max(0, vw - ((Number(wr.x) || 0) + wr.width));
          if (!headerHeight && Number.isFinite(wr.height) && wr.height >= 20 && wr.height <= 80) {
            headerHeight = wr.height;
          }
        }
      }
    } catch {}

    // 2. 兜底：从 Orca 标题栏元素测高度和窗口控制留白
    if (!headerHeight) {
      const hdr = doc.querySelector?.('.right-sidebar-header-inset, .titlebar, .titlebar-left');
      const hr = hdr?.getBoundingClientRect?.();
      if (hr && hr.height >= 20 && hr.height <= 80) headerHeight = hr.height;
    }
    headerHeight = headerHeight || DEFAULT_HEADER_HEIGHT;
    const bandBottom = headerHeight + 6;

    // 自定义 DOM 窗口控制按钮或占位器
    const winCtrlEl = doc.querySelector?.('.window-controls, .window-controls-titlebar-spacer');
    if (winCtrlEl) {
      const wr = getVisibleTitlebarRect(winCtrlEl, vw, bandBottom, win, ignoreRootId);
      if (wr && wr.right >= vw - 10) {
        const inset = Math.max(0, vw - wr.left);
        rightWindowInset = rightWindowInset === null ? inset : Math.max(rightWindowInset, inset);
      }
    }

    // CSS 变量 --window-controls-width 兜底
    if (rightWindowInset === null) {
      const candidates = [
        doc.querySelector?.('.right-sidebar-header-inset'),
        doc.querySelector?.('.app-layout'),
        doc.documentElement,
      ];
      for (let i = 0; i < candidates.length; i += 1) {
        const c = candidates[i];
        if (!c) continue;
        try {
          const val = parsePx(win.getComputedStyle(c).getPropertyValue('--window-controls-width'));
          if (val !== null && val >= 0) {
            rightWindowInset = val;
            break;
          }
        } catch {}
      }
    }

    // 左侧标题栏控件边界
    let leftBound = 0;
    const leftContainer = doc.querySelector?.('.titlebar-left');
    if (leftContainer) {
      const leftBtns = leftContainer.querySelectorAll?.('button, [role="button"]') || [];
      for (let i = 0; i < leftBtns.length; i += 1) {
        const br = getVisibleTitlebarRect(leftBtns[i], vw, bandBottom, win, ignoreRootId);
        if (br && br.right < vw * 0.45 && br.right > leftBound) {
          leftBound = br.right;
        }
      }
    }

    // 采集标题栏右侧全部真实可见控件（含切换右侧边栏、窗格操作、自定义窗口按钮及未来新增右侧按钮）
    const seen = new Set();
    const rightObstacles = [];
    const pushObstacleEl = (el, minLeftRatio) => {
      if (!el || seen.has(el)) return;
      seen.add(el);
      if (leftContainer && leftContainer.contains(el)) return;
      const vr = getVisibleTitlebarRect(el, vw, bandBottom, win, ignoreRootId);
      if (!vr) return;
      if (vr.left < vw * minLeftRatio) return;
      rightObstacles.push({ left: vr.left, right: vr.right });
    };

    const explicitRightSelectors = [
      'button.sidebar-toggle',
      '.right-sidebar-header-no-drag',
      '.right-sidebar-header-no-drag button',
      '.right-sidebar-header-inset button',
      '.right-sidebar-header-inset [role="button"]',
      '[class*="strip-actions"]',
      '[class*="strip-actions"] button',
      '[class*="strip-actions"] [role="button"]',
      '.window-controls',
      '.window-controls button',
    ];
    for (let s = 0; s < explicitRightSelectors.length; s += 1) {
      let list;
      try {
        list = doc.querySelectorAll?.(explicitRightSelectors[s]) || [];
      } catch {
        continue;
      }
      for (let i = 0; i < list.length; i += 1) {
        pushObstacleEl(list[i], 0.35);
      }
    }

    // 通用兜底扫描：捕捉标题栏右半区可能新增的非标签页交互按钮
    const genericButtons = doc.querySelectorAll?.('button, [role="button"]') || [];
    for (let i = 0; i < genericButtons.length; i += 1) {
      const btn = genericButtons[i];
      if (seen.has(btn)) continue;
      if (leftContainer && leftContainer.contains(btn)) continue;
      if (isInsideScrollableTabList(btn)) continue;
      pushObstacleEl(btn, 0.45);
    }

    // 测量 Prism 自身胶囊与面板实际宽度
    const fabRect = ctrlFabEl?.getBoundingClientRect?.();
    const pillWidth = fabRect && fabRect.width >= 24 ? fabRect.width : DEFAULT_PILL_WIDTH;
    const pillHeight = fabRect && fabRect.height >= 16 ? fabRect.height : DEFAULT_PILL_HEIGHT;

    let panelWidth = DEFAULT_PANEL_WIDTH;
    if (ctrlPanelEl) {
      const pr = ctrlPanelEl.getBoundingClientRect?.();
      if (pr && pr.width >= 180) {
        panelWidth = pr.width;
      } else {
        try {
          const cssW = parsePx(win.getComputedStyle(ctrlPanelEl).width);
          if (cssW && cssW >= 180) panelWidth = cssW;
        } catch {}
      }
    }

    return {
      viewportWidth: vw,
      headerHeight,
      pillWidth,
      pillHeight,
      panelWidth,
      rightWindowInset,
      leftWindowInset,
      rightObstacles,
      leftBound,
    };
  }

  /**
   * 探测 Orca 左侧导航栏（nav.group/rail）的停靠锚点：
   * 将 28×28 的 Prism 图标按钮对齐到左侧导航栏顶部图标组下方，彻底避免多窗格分屏时遮挡顶部标签页；
   * 若导航栏被自动隐藏或当前页面无左侧导航栏，返回 null 以便回退至标题栏模式。
   */
  function collectLeftRailAnchor(doc, win, { buttonSize = 28, gap = 14, bottomMargin = 10 } = {}) {
    if (!doc || !win) return null;
    const nav = doc.querySelector?.('nav[class*="rail"]') || doc.querySelector?.('[data-app-left-column] nav');
    if (!nav || !nav.isConnected) return null;

    let ncs;
    try {
      ncs = win.getComputedStyle(nav);
    } catch {
      return null;
    }
    if (!ncs || ncs.display === 'none' || ncs.visibility === 'hidden' || Number(ncs.opacity) <= 0.05) {
      return null;
    }
    const nr = nav.getBoundingClientRect?.();
    if (!nr || nr.width < 24 || nr.width > 80 || nr.height < 120) return null;
    if (nr.right <= 20 || nr.left < -4 || nr.left > 48) return null;

    const toolbar = nav.querySelector?.('[role="toolbar"]') || nav;
    const kids = toolbar.children ? Array.from(toolbar.children) : [];
    const topGroup = kids[0] || null;
    const bottomGroup = kids.length >= 2 ? kids[kids.length - 1] : null;

    const tr = topGroup?.getBoundingClientRect?.();
    const br = bottomGroup?.getBoundingClientRect?.();

    const size = Number.isFinite(Number(buttonSize)) && Number(buttonSize) >= 20 ? Number(buttonSize) : 28;
    const safeGap = Number.isFinite(Number(gap)) && Number(gap) >= 4 ? Number(gap) : 14;
    const safeBottom = Number.isFinite(Number(bottomMargin)) && Number(bottomMargin) >= 4 ? Number(bottomMargin) : 10;

    const minTop = nr.top + 8;
    const rawTop = tr && tr.height > 0 && tr.bottom >= nr.top ? tr.bottom + safeGap : minTop;
    const bottomLimit =
      br && br.height > 0 && br.top > nr.top + size ? Math.min(nr.bottom - safeBottom, br.top - safeBottom) : nr.bottom - safeBottom;

    if (bottomLimit - minTop < size) return null;

    const top = roundTenth(Math.max(minTop, Math.min(rawTop, bottomLimit - size)));
    const left = roundTenth(nr.left + (nr.width - size) / 2);

    return {
      mode: 'rail',
      left,
      top,
      size,
    };
  }

  return {
    DEFAULT_RIGHT,
    DEFAULT_TOP,
    DEFAULT_HEADER_HEIGHT,
    DEFAULT_PILL_WIDTH,
    DEFAULT_PILL_HEIGHT,
    DEFAULT_PANEL_WIDTH,
    DEFAULT_GAP,
    DEFAULT_EDGE_MARGIN,
    computeControlPillLayout,
    computePanelRightOffset,
    getVisibleTitlebarRect,
    isInsideScrollableTabList,
    collectTitlebarMetrics,
    collectLeftRailAnchor,
  };
});
