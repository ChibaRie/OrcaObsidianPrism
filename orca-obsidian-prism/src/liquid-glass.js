// SPDX-License-Identifier: GPL-3.0-only
// Orca Obsidian Prism — 液态玻璃折射镜面（SVG feDisplacementMap + 指针追踪高光）
// Adapted from XiGuaOhh/codex-prism src/runtime/optics/glass.js (GPL-3.0-only).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.__orcaPrismLiquidGlass = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const FILTER_ID = 'orca-prism-lens';
  const DEFS_ID = 'orca-prism-lens-defs';

  function sanitizeFontValue(raw) {
    if (typeof raw !== 'string') return 'default';
    const cleaned = raw.replace(/[\u0000-\u001f\u007f;"'<>\\]/g, '').trim().slice(0, 80);
    return cleaned || 'default';
  }

  function lensMap(w, h, radius, doc = document) {
    const scale = Math.min(1, 512 / w, 192 / h);
    const width = Math.max(2, Math.round(w * scale));
    const height = Math.max(2, Math.round(h * scale));
    const canvas = doc.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    const map = ctx.createImageData(width, height);
    const rgba = map.data;
    const r = Math.max(1, Math.min(radius, w / 2, h / 2));
    const bevel = Math.min(16, r * 0.85, h * 0.23);
    for (let row = 0, i = 0; row < height; row += 1) {
      const y = ((row + 0.5) * h) / height - h / 2;
      const dy = Math.abs(y) - h / 2 + r;
      for (let col = 0; col < width; col += 1, i += 4) {
        const x = ((col + 0.5) * w) / width - w / 2;
        const dx = Math.abs(x) - w / 2 + r;
        const u = Math.max(0, dx);
        const v = Math.max(0, dy);
        const d = Math.sqrt(u * u + v * v);
        const depth = r - d - Math.min(Math.max(dx, dy), 0);
        const f = Math.max(0, Math.min(1, depth / bevel));
        const bend = 118 * (1 - f) * (1 - f);
        rgba[i] = 128 - Math.sign(x) * bend * (d ? u / d : +(dx >= dy));
        rgba[i + 1] = 128 - Math.sign(y) * bend * (d ? v / d : +(dy > dx));
        rgba[i + 2] = 128;
        rgba[i + 3] = 255;
      }
    }
    ctx.putImageData(map, 0, 0);
    const uri = canvas.toDataURL('image/png');
    canvas.width = 0;
    canvas.height = 0;
    return uri;
  }

  function createLiquidGlassController({ doc = document, win = window, isMotionAllowed = () => true } = {}) {
    const ns = 'http://www.w3.org/2000/svg';
    let box = null;
    let specular = null;
    let svg = null;
    let image = null;
    let displacement = null;
    let geometry = '';
    let frame = 0;
    let pointer = null;
    let pending = 0;
    let destroyed = false;
    const maps = new Map();
    const reduced = win.matchMedia ? win.matchMedia('(prefers-reduced-transparency: reduce)') : { matches: false };

    const svgNode = (name, attrs) => {
      const n = doc.createElementNS(ns, name);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      return n;
    };

    function buildSvg() {
      if (svg?.isConnected) return;
      doc.getElementById(DEFS_ID)?.remove();
      svg = svgNode('svg', { width: '0', height: '0', 'aria-hidden': 'true' });
      svg.id = DEFS_ID;
      svg.setAttribute('data-orca-prism-ignore', '1');
      svg.style.cssText = 'position:fixed;pointer-events:none;overflow:hidden;top:0;left:0';
      const defs = svgNode('defs', {});
      const filter = svgNode('filter', {
        id: FILTER_ID,
        x: '0%',
        y: '0%',
        width: '100%',
        height: '100%',
        'color-interpolation-filters': 'sRGB',
      });
      image = svgNode('feImage', {
        preserveAspectRatio: 'none',
        x: '0%',
        y: '0%',
        width: '100%',
        height: '100%',
        result: 'normal',
      });
      displacement = svgNode('feDisplacementMap', {
        in: 'SourceGraphic',
        in2: 'normal',
        xChannelSelector: 'R',
        yChannelSelector: 'G',
        scale: '0',
      });
      filter.append(image, displacement);
      defs.append(filter);
      svg.append(defs);
      doc.body.append(svg);
    }

    function suspend() {
      pointer = null;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }

    function resetLight() {
      suspend();
      if (specular) specular.style.removeProperty('--op-glass-hot');
    }

    function release() {
      clearTimeout(pending);
      pending = 0;
      resetLight();
      for (const el of doc.querySelectorAll('[data-op-glass]')) {
        el.querySelectorAll(':scope > .op-glass-light').forEach((n) => n.remove());
        el.removeAttribute('data-op-glass');
      }
      box = null;
      specular = null;
      svg?.remove();
      svg = null;
      image = null;
      displacement = null;
      geometry = '';
    }

    function refreshMap(w, h, radius, key, strength) {
      pending = 0;
      if (destroyed || !box?.isConnected || geometry !== key) return;
      try {
        buildSvg();
        const src = maps.get(key) || lensMap(w, h, radius, doc);
        if (!src) return;
        if (!maps.has(key) && maps.size >= 4) maps.delete(maps.keys().next().value);
        maps.set(key, src);
        if (image.getAttribute('href') !== src) image.setAttribute('href', src);
        displacement.setAttribute('scale', ((strength / 100) * 20).toFixed(2));
        box.setAttribute('data-op-glass', 'lens');
      } catch {}
    }

    function apply(composerEl, cfg) {
      if (destroyed) return;
      const strength = Math.max(0, Math.min(100, Number(cfg?.glassStrength ?? 58)));
      const on = Boolean(cfg?.enabled && !cfg?.performanceMode && cfg?.liquidGlass !== false && strength > 0 && !reduced.matches);
      const de = doc.documentElement;
      if (on) {
        de.setAttribute('data-orca-prism-liquid-glass', '1');
        de.style.setProperty('--op-glass-strength', String(strength / 100));
      } else {
        de.removeAttribute('data-orca-prism-liquid-glass');
        de.style.removeProperty('--op-glass-strength');
      }
      if (!on || !composerEl || !composerEl.isConnected) {
        release();
        return;
      }

      if (composerEl !== box || !specular?.isConnected) {
        release();
        box = composerEl;
        box.querySelectorAll(':scope > .op-glass-light').forEach((n) => n.remove());
        specular = doc.createElement('i');
        specular.className = 'op-glass-light';
        specular.setAttribute('aria-hidden', 'true');
        box.append(specular);
      }

      if (!isMotionAllowed()) resetLight();
      const radius = Number.parseFloat(win.getComputedStyle(box).borderTopLeftRadius) || 14;
      const w = box.offsetWidth;
      const h = box.offsetHeight;
      if (w < 8 || h < 8) return;
      const key = `${w}/${h}/${Math.round(radius)}`;
      if (geometry !== key) {
        const initial = !geometry;
        geometry = key;
        clearTimeout(pending);
        pending = 0;
        if (initial) box.setAttribute('data-op-glass', 'frost');
        if (typeof CSS !== 'undefined' && CSS.supports?.('backdrop-filter', `url("#${FILTER_ID}")`)) {
          if (initial || maps.has(key)) refreshMap(w, h, radius, key, strength);
          else pending = setTimeout(() => refreshMap(w, h, radius, key, strength), 180);
        }
      }
      if (displacement) displacement.setAttribute('scale', ((strength / 100) * 20).toFixed(2));
    }

    function paint() {
      frame = 0;
      if (!pointer || !specular || !box?.isConnected) return;
      const r = box.getBoundingClientRect();
      const x = pointer.x - r.left;
      const y = pointer.y - r.top;
      const gap = Math.hypot(Math.max(-x, 0, x - r.width), Math.max(-y, 0, y - r.height));
      if (gap >= 135) {
        specular.style.removeProperty('--op-glass-hot');
        return;
      }
      specular.style.setProperty('--op-glass-hot', (1 - gap / 135).toFixed(2));
      specular.style.setProperty('--op-glass-x', Math.round(x) + 'px');
      specular.style.setProperty('--op-glass-y', Math.round(y) + 'px');
    }

    const onPointerMove = (e) => {
      if (destroyed || !box || !isMotionAllowed() || e.pointerType === 'touch') return;
      pointer = { x: e.clientX, y: e.clientY };
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onLeave = () => resetLight();
    win.addEventListener('pointermove', onPointerMove, { passive: true });
    win.addEventListener('blur', onLeave);
    doc.addEventListener('pointerleave', onLeave);

    return {
      apply,
      destroy() {
        destroyed = true;
        win.removeEventListener('pointermove', onPointerMove);
        win.removeEventListener('blur', onLeave);
        doc.removeEventListener('pointerleave', onLeave);
        release();
        maps.clear();
        doc.documentElement.removeAttribute('data-orca-prism-liquid-glass');
        doc.documentElement.style.removeProperty('--op-glass-strength');
      },
    };
  }

  return {
    FILTER_ID,
    DEFS_ID,
    sanitizeFontValue,
    lensMap,
    createLiquidGlassController,
  };
});
