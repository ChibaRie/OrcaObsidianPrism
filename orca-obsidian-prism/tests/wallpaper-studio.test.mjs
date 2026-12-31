import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import {
  MAX_LIBRARY,
  SCENES,
  SPECTRUM,
  createDefaultWallpaperConfig,
  normalizeWallpaperConfig,
  readSpectrumPreviewDataUrl,
  readWallpaperPreviews,
  removeWallpaperFromLibrary,
  resolveActiveWallpaperDiskAsset,
  resolveSpectrumVideoPath,
  saveWallpaperBuffer,
} from '../src/wallpaper-store.mjs';
import '../src/wallpaper-color.js';
import '../src/wallpaper-scenes.js';

const { deriveWallpaperPalette } = globalThis.__orcaPrismWallpaperColor;
const scenesApi = globalThis.__orcaPrismWallpaperScenes;

function tempHome(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'orca-wp-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('壁纸配置归一化：防路径穿越、限制媒体 MIME 与数值范围、保留收藏与最近记录', () => {
  const normalized = normalizeWallpaperConfig({
    enabled: true,
    scene: 'aurora',
    file: '../etc/passwd',
    mime: 'image/png',
    dim: 999,
    blur: -4,
    panelAlpha: 120,
    bubbleAlpha: 45,
    convOverlay: 95,
    fit: 'stretch',
    position: 'diagonal',
    favorites: ['aurora', 'invalid-key', SPECTRUM.file],
    recent: ['aurora', 'ember', 'aurora'],
  });
  assert.equal(normalized.enabled, true);
  assert.equal(normalized.scene, 'aurora');
  assert.equal(normalized.file, '');
  assert.equal(normalized.dim, 90);
  assert.equal(normalized.blur, 0);
  assert.equal(normalized.panelAlpha, 100);
  assert.equal(normalized.bubbleAlpha, 45);
  assert.equal(normalized.convOverlay, 95);
  assert.equal(normalizeWallpaperConfig({ convOverlay: 101 }).convOverlay, 100);
  assert.equal(normalizeWallpaperConfig({ convOverlay: 0 }).convOverlay, 0);
  assert.equal(normalized.fit, 'cover');
  assert.equal(normalized.position, 'center');
  assert.deepEqual(normalized.favorites, ['aurora', SPECTRUM.file]);
  assert.deepEqual(normalized.recent, ['aurora', 'ember']);
});

test('本地壁纸库原子保存、缩略图读取、上限拦截与安全清理', (t) => {
  const home = tempHome(t);
  const pngBytes = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
  const fakeThumb = '/9j/4AAQSkZJRgABAQAAAQABAAA=';

  const saved = saveWallpaperBuffer(
    {
      buffer: pngBytes,
      name: '测试壁纸.png',
      mime: 'image/png',
      thumb: fakeThumb,
      currentWallpaper: createDefaultWallpaperConfig(),
    },
    home
  );
  assert.match(saved.fileName, /^active-wallpaper-[a-f0-9]{24}\.png$/);
  assert.equal(fs.existsSync(saved.target), true);
  assert.equal(saved.wallpaper.enabled, true);
  assert.equal(saved.wallpaper.kind, 'image');
  assert.equal(saved.wallpaper.library.length, 1);

  const previews = readWallpaperPreviews(saved.wallpaper, home);
  assert.equal(previews[saved.fileName], 'data:image/jpeg;base64,' + fakeThumb);

  const diskAsset = resolveActiveWallpaperDiskAsset({ enabled: true, wallpaper: saved.wallpaper }, { homeDir: home });
  assert.ok(diskAsset && diskAsset.file === saved.fileName && diskAsset.mime === 'image/png');

  // 填满上限后继续添加不同内容应抛出 library-full
  let wp = saved.wallpaper;
  for (let i = 1; i < MAX_LIBRARY; i += 1) {
    wp = saveWallpaperBuffer(
      { buffer: Buffer.from(`img-data-${i}`), name: `wp-${i}.png`, mime: 'image/png', currentWallpaper: wp },
      home
    ).wallpaper;
  }
  assert.equal(wp.library.length, MAX_LIBRARY);
  assert.throws(
    () =>
      saveWallpaperBuffer(
        { buffer: Buffer.from('overflow-img'), name: 'over.png', mime: 'image/png', currentWallpaper: wp },
        home
      ),
    /library-full/
  );

  // 移除壁纸同步删除磁盘文件与缩略图
  const afterRemove = removeWallpaperFromLibrary(wp, saved.fileName, home);
  assert.equal(afterRemove.library.some((x) => x.file === saved.fileName), false);
  assert.equal(fs.existsSync(saved.target), false);
  assert.equal(fs.existsSync(saved.target + '.preview'), false);
});

test('内置极光流光视频与封面资源存在且可解析', () => {
  const videoPath = resolveSpectrumVideoPath();
  assert.ok(videoPath && fs.existsSync(videoPath), '内置 Prism-Spectrum.mp4 应存在');
  const poster = readSpectrumPreviewDataUrl();
  assert.ok(poster.startsWith('data:image/jpeg;base64,'), '内置 preview.jpg 封面应可读');
  const asset = resolveActiveWallpaperDiskAsset({
    enabled: true,
    wallpaper: { ...createDefaultWallpaperConfig(), enabled: true, file: SPECTRUM.file, mime: SPECTRUM.mime },
  });
  assert.ok(asset && asset.file === SPECTRUM.file && asset.size > 1_000_000);
});

test('壁纸智能取色：高饱和图像生成 4 色高可读调色板，中性灰回退冷灰蓝', () => {
  const makeSolid = (r, g, b) => {
    const arr = new Uint8ClampedArray(40 * 28 * 4);
    for (let i = 0; i < arr.length; i += 4) {
      arr[i] = r;
      arr[i + 1] = g;
      arr[i + 2] = b;
      arr[i + 3] = 255;
    }
    return arr;
  };
  const darkPalette = deriveWallpaperPalette(makeSolid(230, 140, 60), false);
  const lightPalette = deriveWallpaperPalette(makeSolid(230, 140, 60), true);
  assert.equal(darkPalette.length, 4);
  assert.equal(lightPalette.length, 4);
  for (const hex of [...darkPalette, ...lightPalette]) {
    assert.match(hex, /^#[0-9a-f]{6}$/);
  }
  assert.notEqual(darkPalette[1], lightPalette[1], '暗/浅模式需分别满足可读亮度约束');

  const neutral = deriveWallpaperPalette(makeSolid(128, 128, 128), false);
  assert.equal(neutral.length, 4);
  assert.deepEqual(scenesApi.SCENES, SCENES);
});

test('对话画布壁纸穿透与矩阵字符波纹叠加契约（CSS 与光学桥）', () => {
  const css = fs.readFileSync(new URL('../src/orca-prism.css', import.meta.url), 'utf8');
  const optics = fs.readFileSync(new URL('../src/orca-optics-bridge.js', import.meta.url), 'utf8');

  // Orca 工作区壳层 ::before 实色底与 .bg-chat-pane 必须在壁纸模式下透明化，确保对话框可透出壁纸
  assert.match(css, /\[data-orca-prism-wallpaper="1"\][\s\S]*\[data-workspace-shell-content\]\[data-shell-card-below-header\]:not\(\[data-shell-card-page\]\)::before/);
  assert.match(css, /\[data-orca-prism-wallpaper="1"\][\s\S]*\.bg-chat-pane/);
  assert.match(css, /\[data-orca-prism-wallpaper="1"\][\s\S]*\[data-native-chat-root\]\.bg-chat-canvas/);
  assert.match(css, /\[data-orca-prism-wallpaper="1"\][\s\S]*\.bg-shell-frame/);
  assert.match(css, /\[data-orca-prism-wallpaper="1"\][\s\S]*\.to-worktree-sidebar/);

  // 壁纸与矩阵字符波纹同时开启时，必须提供透明叠加层与明暗双主题对比度光晕
  assert.match(css, /#orca-prism-matrix-ripple-layer\[data-full-viewport="1"\]\s*\{[\s\S]*position:\s*fixed[\s\S]*z-index:\s*-1/);
  assert.match(optics, /data-full-viewport/);
  assert.match(css, /html\[data-orca-prism="1"\]\[data-orca-prism-wallpaper="1"\]\[data-ag-cs-conv-ripple="1"\] #orca-prism-matrix-ripple-layer\s*\{[\s\S]*background:\s*transparent\s*!important/);
  assert.match(css, /html\[data-orca-prism="1"\]\[data-orca-prism-wallpaper="1"\]\[data-ag-cs-conv-ripple="1"\]\[data-ag-cs-theme="dark"\] #orca-prism-matrix-ripple-layer \.op-matrix-ripple-canvas/);
  assert.match(css, /html\[data-orca-prism="1"\]\[data-orca-prism-wallpaper="1"\]\[data-ag-cs-conv-ripple="1"\]\[data-ag-cs-theme="light"\] #orca-prism-matrix-ripple-layer \.op-matrix-ripple-canvas/);

  // 光学桥需在壁纸状态/主色变化时失效缓存并调整叠层透明度与星云强度
  assert.match(optics, /data-orca-prism-wallpaper/);
  assert.match(optics, /--op-wp-tone-1/);
  assert.match(optics, /wallpaperOn \? \(dark \? 0\.96 : 0\.86\)/);
});

test('Wallpaper Engine 独立播放时拖动底色遮罩等滑块不得将 data-orca-prism-wallpaper 置 0 或销毁 WE 壁纸层', () => {
  const runtimeSrc = fs.readFileSync(new URL('../src/wallpaper-runtime.js', import.meta.url), 'utf8');
  const rendererSrc = fs.readFileSync(new URL('../src/wallpaper-engine/renderer.mjs', import.meta.url), 'utf8');
  const sandbox = {};
  vm.runInNewContext(runtimeSrc, sandbox);
  const { mountWallpaperRuntime } = sandbox.__orcaPrismWallpaperRuntime;

  const styleMap = new Map();
  const rootAttrs = new Map();
  const layerAttrs = new Map([['data-we-owned', '1']]);
  let weMediaConnected = true;
  let layerConnected = true;
  const weVideo = { tagName: 'VIDEO', className: 'op-wp-media we-gallery-video' };
  const weLayer = {
    id: 'orca-prism-wallpaper-layer',
    get isConnected() {
      return layerConnected;
    },
    getAttribute: (k) => layerAttrs.get(k) ?? null,
    setAttribute: (k, v) => layerAttrs.set(k, String(v)),
    toggleAttribute: (k, force) => {
      if (force) layerAttrs.set(k, '');
      else layerAttrs.delete(k);
    },
    querySelector: (sel) => {
      if (!weMediaConnected) return null;
      if (sel.includes('.we-gallery-video') || sel.includes('.op-wp-media')) return weVideo;
      return null;
    },
    remove: () => {
      layerConnected = false;
    },
  };

  const doc = {
    hidden: false,
    hasFocus: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
    getElementById: (id) => (id === 'orca-prism-wallpaper-layer' && layerConnected ? weLayer : null),
    documentElement: {
      style: {
        setProperty: (k, v) => styleMap.set(k, String(v)),
        removeProperty: (k) => styleMap.delete(k),
        [Symbol.iterator]: () => styleMap.keys(),
      },
      setAttribute: (k, v) => rootAttrs.set(k, String(v)),
      getAttribute: (k) => rootAttrs.get(k) ?? null,
      removeAttribute: (k) => rootAttrs.delete(k),
    },
  };
  const win = {
    addEventListener: () => {},
    removeEventListener: () => {},
    __orcaPrismEngineMedia: { clean() {} },
  };
  const mediaChanges = [];
  const rt = mountWallpaperRuntime({
    doc,
    win,
    onMediaChange: (m) => mediaChanges.push(m),
  });

  // 关闭内置壁纸后开启 Wallpaper Engine，拖动底色遮罩/模糊/面板浓度滑块
  rt.apply({
    enabled: true,
    wallpaper: { enabled: false, dim: 67, blur: 0, panelAlpha: 12, bubbleAlpha: 75, convOverlay: 10 },
  });
  assert.equal(rootAttrs.get('data-orca-prism-wallpaper'), '1', 'WE 播放时侧栏透明属性必须保持为 1');
  assert.equal(layerConnected, true, '不得移除 WE 拥有的壁纸层');
  assert.equal(styleMap.get('--op-wp-dim'), '0.67');
  assert.equal(styleMap.get('--op-wp-panel-alpha'), '0.12');
  assert.equal(styleMap.get('--op-wp-blur'), '0px');
  assert.equal(layerAttrs.has('data-sharp'), true, 'blur=0 时同步开启清晰模式');
  assert.equal(rt.active, true);
  assert.equal(rt.media, weVideo);
  assert.equal(mediaChanges.at(-1), weVideo);

  // 关闭 Wallpaper Engine 后再同步，应恢复 data-orca-prism-wallpaper="0"
  delete win.__orcaPrismEngineMedia;
  weMediaConnected = false;
  rt.apply({
    enabled: true,
    wallpaper: { enabled: false, dim: 67, blur: 2, panelAlpha: 12, bubbleAlpha: 75, convOverlay: 10 },
  });
  assert.equal(rootAttrs.get('data-orca-prism-wallpaper'), '0');
  assert.equal(rt.active, false);
  assert.equal(rt.media, null);
  rt.destroy();

  // Wallpaper Engine 渲染器挂接与清理均需回调 __orcaPrismSyncWallpaperState
  assert.match(rendererSrc, /window\.__orcaPrismSyncWallpaperState\?\.\(\)/);
});
