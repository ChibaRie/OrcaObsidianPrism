import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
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
  assert.equal(normalized.convOverlay, 85);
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
