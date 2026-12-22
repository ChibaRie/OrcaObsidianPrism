// SPDX-License-Identifier: GPL-3.0-only
// Orca Obsidian Prism — 壁纸智能取色引擎（本地 40×28 环形色相直方图，视频仅采首帧零闪烁）
// Adapted from XiGuaOhh/codex-prism src/runtime/optics/color.js (GPL-3.0-only).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.__orcaPrismWallpaperColor = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function deriveWallpaperPalette(pixels, light) {
    const bins = new Float64Array(36);
    let total = 0;
    let samples = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 128) continue;
      const r = pixels[i] / 255;
      const g = pixels[i + 1] / 255;
      const b = pixels[i + 2] / 255;
      const hi = Math.max(r, g, b);
      const lo = Math.min(r, g, b);
      const c = hi - lo;
      if (hi < 0.055 || lo > 0.96) continue;
      samples += 1;
      if (c < 0.043) continue;
      const hue = hi === r ? (g - b) / c : hi === g ? 2 + (b - r) / c : 4 + (r - g) / c;
      const index = Math.round(hue * 6 + 36) % 36;
      const weight = c * (0.35 + 0.65 * hi);
      for (let d = -2; d <= 2; d += 1) {
        bins[(index + d + 36) % 36] += weight * (3 - Math.abs(d));
      }
      total += weight;
    }

    let peak = 0;
    for (let i = 1; i < 36; i += 1) {
      if (bins[i] > bins[peak]) peak = i;
    }
    let other = -1;
    for (let i = 0; i < 36; i += 1) {
      const d = Math.abs(i - peak);
      if (Math.min(d, 36 - d) < 5 || bins[i] < bins[peak] * 0.16) continue;
      if (other < 0 || bins[i] > bins[other]) other = i;
    }

    const neutral = !samples || total / samples < 0.021;
    const h = neutral ? 218 : peak * 10;
    const second = other < 0 ? h + (h < 70 ? -32 : 38) : other * 10;
    const saturation = neutral ? 0.09 : Math.min(0.79, 0.57 + (total / samples) * 0.64);

    const rgb = (angle, s, l) => {
      const a = s * Math.min(l, 1 - l);
      return [0, 8, 4].map((n) => {
        const k = (n + (angle + 360) / 30) % 12;
        return Math.round(255 * (l - a * Math.max(-1, Math.min(1, k - 3, 9 - k))));
      });
    };
    const luminance = (values) =>
      values.reduce((y, v, i) => {
        const a = v / 255;
        return y + [0.2126, 0.7152, 0.0722][i] * (a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4);
      }, 0);
    const hex = (channels) => '#' + channels.map((v) => v.toString(16).padStart(2, '0')).join('');

    function readable(angle) {
      let l = light ? 0.42 : 0.69;
      for (let step = 0; step < 18; step += 1) {
        const color = rgb(angle, saturation, l);
        const y = luminance(color);
        if (light ? y <= 0.139 : y >= 0.405) return hex(color);
        l += light ? -0.018 : 0.017;
      }
      return light ? '#31506c' : '#b6d5ed';
    }

    return [
      hex(rgb(h - 9, saturation * 0.69, light ? 0.63 : 0.86)),
      readable(h),
      readable(second),
      hex(rgb(second + 16, saturation * 0.86, light ? 0.42 : 0.65)),
    ];
  }

  function createWallpaperColorSampler({ doc = document, isLight = () => false, onChange = null } = {}) {
    let source = null;
    let url = '';
    let pixels = null;
    let cleanup = null;
    let colors = null;
    let shade = false;

    function commit(next) {
      if (String(next) === String(colors)) return;
      colors = next;
      const de = doc.documentElement;
      for (let i = 0; i < 4; i += 1) {
        if (next) de.style.setProperty('--op-wp-tone-' + i, next[i]);
        else de.style.removeProperty('--op-wp-tone-' + i);
      }
      if (next) de.setAttribute('data-orca-prism-wp-tint', '1');
      else de.removeAttribute('data-orca-prism-wp-tint');
      onChange?.(next);
    }

    function sample() {
      if (!source) return;
      const isVideo = source.tagName === 'VIDEO';
      if (source.src !== url || (isVideo ? source.readyState < 2 : !source.complete || !source.naturalWidth)) {
        return;
      }
      try {
        const cv = doc.createElement('canvas');
        cv.width = 40;
        cv.height = 28;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(source, 0, 0, cv.width, cv.height);
        pixels = ctx.getImageData(0, 0, cv.width, cv.height).data;
        cv.width = 0;
        cv.height = 0;
        shade = Boolean(isLight());
        commit(deriveWallpaperPalette(pixels, shade));
      } catch {
        pixels = null;
        commit(null);
      }
    }

    function apply(node, enabled) {
      const next = enabled ? node : null;
      if (next && source === next && url === next.src) {
        const curLight = Boolean(isLight());
        if (pixels && shade !== curLight) {
          shade = curLight;
          commit(deriveWallpaperPalette(pixels, shade));
        }
        return;
      }
      cleanup?.();
      cleanup = null;
      source = null;
      pixels = null;
      url = '';
      commit(null);
      if (!next) return;
      source = next;
      url = next.src;
      const readyEv = next.tagName === 'VIDEO' ? 'loadeddata' : 'load';
      next.addEventListener(readyEv, sample, { once: true });
      cleanup = () => next.removeEventListener(readyEv, sample);
      sample();
    }

    function destroy() {
      cleanup?.();
      cleanup = null;
      source = null;
      pixels = null;
      commit(null);
    }

    return {
      apply,
      get colors() {
        return colors;
      },
      destroy,
    };
  }

  return {
    deriveWallpaperPalette,
    createWallpaperColorSampler,
  };
});
