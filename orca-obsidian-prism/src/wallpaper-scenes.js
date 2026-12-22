// SPDX-License-Identifier: GPL-3.0-only
// Orca Obsidian Prism — 6 套确定性程序化风景壁纸（离线零网络，缩略图与 1080p 画布同源渲染）
// Adapted from XiGuaOhh/codex-prism src/runtime/scenes.js (GPL-3.0-only).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.__orcaPrismWallpaperScenes = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const SCENES = Object.freeze(['aurora', 'ember', 'moon', 'mist', 'dune', 'lagoon']);
  const SCENE_META = Object.freeze([
    { key: 'aurora', zh: '极光湾', en: 'Aurora' },
    { key: 'ember', zh: '晚霞', en: 'Afterglow' },
    { key: 'moon', zh: '月海', en: 'Moonrise' },
    { key: 'mist', zh: '雾岚', en: 'Haze' },
    { key: 'dune', zh: '暖沙', en: 'Dunes' },
    { key: 'lagoon', zh: '碧湖', en: 'Lagoon' },
  ]);

  const PALETTES = {
    aurora: ['#050e24', '#123556', '#60d7bb', '#b3ead0', '#273355', '#102239', '#071124'],
    ember: ['#221c48', '#935579', '#f3a378', '#ffe4ac', '#754157', '#44223f', '#1c192f'],
    moon: ['#090a22', '#302f68', '#887ac8', '#d8c8fa', '#494777', '#252652', '#0d1331'],
    mist: ['#92afbe', '#d1dddf', '#ffedcf', '#fffae8', '#98a5a2', '#587679', '#29434e'],
    dune: ['#b4c4df', '#f3cebc', '#ffe6bb', '#fffcde', '#de996e', '#bd6e50', '#7d3b42'],
    lagoon: ['#09314e', '#127f94', '#9ddccb', '#f5fada', '#387581', '#114b61', '#072b43'],
  };

  const sceneCache = new Map();

  function renderSceneDataUrl(id, large = false, doc = typeof document !== 'undefined' ? document : null) {
    if (!doc) return '';
    const key = id + ':' + (large ? 'lg' : 'sm');
    if (sceneCache.has(key)) return sceneCache.get(key);
    const colors = PALETTES[id];
    if (!colors) return '';

    const canvas = doc.createElement('canvas');
    const w = (canvas.width = large ? 1920 : 336);
    const h = (canvas.height = large ? 1080 : 189);
    const g = canvas.getContext('2d', { alpha: false });
    if (!g) return '';

    const night = id === 'moon' || id === 'aurora' || id === 'ember';
    const lake = id === 'aurora' || id === 'moon' || id === 'lagoon';
    const soft = id === 'dune';
    let seed = 901 + SCENES.indexOf(id) * 303;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;

    const circle = (x, y, r, fill) => {
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      g.fillStyle = fill;
      g.fill();
    };
    const gradient = (x, y, r, c) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, c);
      gr.addColorStop(1, c.slice(0, 7) + '00');
      circle(x, y, r, gr);
    };

    g.scale(w / 1600, h / 900);
    const sky = g.createLinearGradient(0, 0, 0, 630);
    [0, 0.54, 0.92, 1].forEach((v, i) => sky.addColorStop(v, colors[i]));
    g.fillStyle = sky;
    g.fillRect(0, 0, 1600, 900);

    const sx = id === 'mist' || id === 'moon' || id === 'ember' ? 1160 : 492;
    const sy = id === 'moon' ? 229 : id === 'ember' ? 474 : 322;

    if (night) {
      for (let i = 0; i < 430; i += 1) {
        const x = random() * 1600;
        const y = random() * 513;
        g.globalAlpha = (1 - y / 516) * random();
        circle(x, y, random() ** 4 * 1.7 + 0.5, '#f6f3fa');
      }
    }
    g.globalAlpha = 1;

    if (id === 'aurora') {
      g.globalCompositeOperation = 'screen';
      for (let a = 0; a < 2; a += 1) {
        for (let x = 0; x < 1600; x += 2) {
          const t = x / 1600;
          const b = 420 - 220 * t + 98 * Math.sin(t * 6 + 1 + a) + 54 * Math.sin(t * 10 + a) + 60 * a;
          const l = 136 + 186 * Math.sin(t * 7 + 1) ** 2 + random() * 34;
          const col = a ? '#8184ff' : '#25e1b2';
          const gl = g.createLinearGradient(0, b - l, 0, b + 60);
          gl.addColorStop(0, col + '00');
          gl.addColorStop(0.8, col + 'bb');
          gl.addColorStop(1, col + '00');
          g.globalAlpha = (0.65 + 0.35 * random()) * (a ? 0.45 : 0.86);
          g.fillStyle = gl;
          g.fillRect(x, b - l, 2.2, l + 60);
        }
      }
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    } else {
      gradient(sx, sy, 418, colors[3] + '88');
      gradient(sx, sy, 128, colors[3] + '84');
      circle(sx, sy, id === 'moon' ? 71 : 54, colors[3]);
    }

    const ridge = (layer, y, fill) => {
      const phase = random() * 12;
      const corr = new Float32Array(1601);
      for (let freq = 2; freq < 700; freq *= 2) {
        const pitch = 1600 / freq;
        let a = random() - 0.5;
        let b = random() - 0.5;
        for (let x = 0; x <= 1600; x += 1) {
          if (Math.floor(x / pitch) !== Math.floor((x - 1) / pitch)) {
            a = b;
            b = random() - 0.5;
          }
          const t = (x / pitch) % 1;
          corr[x] += ((a + (b - a) * t) * 255) / freq ** 0.78;
        }
      }
      g.beginPath();
      g.moveTo(0, 900);
      for (let x = 0; x <= 1600; x += 1) {
        const u = x / 1600;
        const profile = soft
          ? Math.sin(u * 6 + phase) * 82 + Math.sin(phase + u * 9) * 14
          : corr[x] + 53 * Math.sin(phase + u * 8) - 160 * Math.pow(Math.abs(u - 0.5) * 2, 3);
        corr[x] = y + profile;
        g.lineTo(x, corr[x]);
      }
      g.lineTo(1600, 900);
      g.closePath();
      g.fillStyle = fill;
      g.fill();

      if (soft) {
        g.beginPath();
        g.moveTo(0, 900);
        for (let x = 0; x <= 1600; x += 1) {
          g.lineTo(x, corr[x] + Math.max(0, Math.sin(x * 0.004 + phase)) * 150);
        }
        g.lineTo(1600, 900);
        g.fillStyle = '#36123330';
        g.fill();
      }
      if (layer >= 3 && !soft && id !== 'lagoon') {
        g.fillStyle = fill;
        for (let x = 0; x < 1600; x += 2) {
          const height = (random() ** 3 + 0.12) * (layer === 4 ? 68 : 27);
          const base = corr[x] + 6;
          for (let n = 0; n < 3; n += 1) {
            const r = height * (0.08 + 0.029 * n);
            const b = base - (2 - n) * height * 0.23;
            g.beginPath();
            g.moveTo(x - r, b);
            g.lineTo(x, b - 0.61 * height);
            g.lineTo(x + r, b);
            g.fill();
          }
        }
      }
    };

    ridge(0, 520, colors[4] + '77');
    ridge(1, 584, colors[4]);
    ridge(2, 643, colors[5]);

    if (lake) {
      const water = g.createLinearGradient(0, 625, 0, 900);
      water.addColorStop(0, colors[2]);
      water.addColorStop(0.5, colors[1]);
      water.addColorStop(1, colors[0]);
      g.fillStyle = water;
      g.fillRect(0, 624, 1600, 280);
      for (let j = 0; j < 1650; j += 1) {
        const t = random();
        const x = random() * 1600;
        const lit = Math.abs(sx - x) < (30 + 240 * t) * random();
        g.globalAlpha = random() * (lit ? 0.77 : 0.2);
        g.fillStyle = lit ? colors[3] : colors[5];
        g.fillRect(x, 625 + t * 275, 3 + random() * 110 * t, 1 + 2 * t);
      }
      g.globalAlpha = 1;
    }

    ridge(3, lake ? 879 : 722, colors[5]);
    ridge(4, lake ? 958 : 835, colors[6]);

    if (!night) {
      for (let k = 0; k < 7; k += 1) {
        const x = 1030 + random() * 262;
        const y = 252 + random() * 135;
        const l = 6 + random() * 10;
        g.beginPath();
        g.moveTo(x - l, y - l * 0.3);
        g.quadraticCurveTo(x - l * 0.3, y - l * 0.35, x, y);
        g.quadraticCurveTo(x + l * 0.24, y - l * 0.5, x + l * 0.93, y - l * 0.68);
        g.strokeStyle = colors[6];
        g.lineWidth = 2;
        g.stroke();
      }
    }

    if (large) {
      const pixels = g.getImageData(0, 0, w, h);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const noise = (random() - 0.5) * 7;
        for (let c = 0; c < 3; c += 1) pixels.data[i + c] += noise;
      }
      g.putImageData(pixels, 0, 0);
    }

    const url = canvas.toDataURL('image/webp', large ? 0.94 : 0.88);
    if (large) {
      for (const k of sceneCache.keys()) {
        if (k.endsWith(':lg')) sceneCache.delete(k);
      }
    }
    sceneCache.set(key, url);
    return url;
  }

  function clearSceneCache() {
    sceneCache.clear();
  }

  return {
    SCENES,
    SCENE_META,
    PALETTES,
    renderSceneDataUrl,
    clearSceneCache,
  };
});
