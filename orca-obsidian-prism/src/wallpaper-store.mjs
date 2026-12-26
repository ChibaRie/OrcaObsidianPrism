// SPDX-License-Identifier: GPL-3.0-only
// Orca Obsidian Prism — 本地壁纸库原子存储、安全校验与内置极光流光资源管理
// Adapted from XiGuaOhh/codex-prism (GPL-3.0-only).
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCENES = Object.freeze(['aurora', 'ember', 'moon', 'mist', 'dune', 'lagoon']);
export const WALLPAPER_FITS = Object.freeze(['cover', 'contain']);
export const WALLPAPER_POSITIONS = Object.freeze(['center', 'top', 'bottom', 'left', 'right']);
export const MAX_LIBRARY = 16;

export const ALLOWED_IMAGE_MIMES = Object.freeze([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
]);
export const ALLOWED_VIDEO_MIMES = Object.freeze(['video/mp4', 'video/webm']);
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export const SPECTRUM = Object.freeze({
  file: '@spectrum',
  name: '极光流光',
  mime: 'video/mp4',
});

const PKG_ROOT = fileURLToPath(new URL('../', import.meta.url));

const MIME_TO_EXT = Object.freeze({
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
});

export function createDefaultWallpaperConfig() {
  return {
    enabled: false,
    kind: 'none',
    scene: '',
    file: '',
    name: '',
    mime: '',
    library: [],
    favorites: [],
    recent: [],
    dim: 28,
    blur: 3,
    panelAlpha: 56,
    bubbleAlpha: 54,
    convOverlay: 18,
    fit: 'cover',
    position: 'center',
    pauseOnBlur: true,
  };
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function pickEnum(value, allowed, fallback) {
  return typeof value === 'string' && allowed.includes(value) ? value : fallback;
}

export function sanitizeSafeFileName(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..') || trimmed.includes('\0')) {
    return '';
  }
  return /^[A-Za-z0-9._-]{1,128}$/.test(trimmed) ? trimmed : '';
}

function sanitizeDisplayName(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 128);
}

export function normalizeWallpaperConfig(raw) {
  const def = createDefaultWallpaperConfig();
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};

  const parseMedia = (item) => {
    const mime = typeof item?.mime === 'string' ? item.mime.trim().toLowerCase() : '';
    const file = sanitizeSafeFileName(item?.file);
    if (!file || (!ALLOWED_IMAGE_MIMES.includes(mime) && !ALLOWED_VIDEO_MIMES.includes(mime))) return null;
    return { file, name: sanitizeDisplayName(item?.name) || file, mime };
  };

  const active = src.file === SPECTRUM.file ? SPECTRUM : parseMedia(src);
  const unique = new Map();
  for (const entry of [active, ...(Array.isArray(src.library) ? src.library : [])]) {
    if (entry?.file === SPECTRUM.file) continue;
    const item = parseMedia(entry);
    if (item && !unique.has(item.file)) unique.set(item.file, item);
    if (unique.size === MAX_LIBRARY) break;
  }

  const scene = pickEnum(src.scene, SCENES, '');
  const gallery = new Set([...SCENES, SPECTRUM.file, ...unique.keys()]);
  const subset = (keys) => [...new Set(Array.isArray(keys) ? keys.filter((k) => gallery.has(k)) : [])];

  return {
    enabled: src.enabled === true && Boolean(scene || active),
    kind: active ? (ALLOWED_VIDEO_MIMES.includes(active.mime) ? 'video' : 'image') : 'none',
    file: active?.file || '',
    name: active?.name || '',
    mime: active?.mime || '',
    scene,
    library: [...unique.values()],
    favorites: subset(src.favorites),
    recent: subset(src.recent).slice(0, 12),
    dim: clampInt(src.dim, 0, 90, def.dim),
    blur: clampInt(src.blur, 0, 24, def.blur),
    panelAlpha: clampInt(src.panelAlpha, 0, 100, def.panelAlpha),
    bubbleAlpha: clampInt(src.bubbleAlpha, 0, 100, def.bubbleAlpha),
    convOverlay: clampInt(src.convOverlay, 0, 100, def.convOverlay),
    fit: pickEnum(src.fit, WALLPAPER_FITS, def.fit),
    position: pickEnum(src.position, WALLPAPER_POSITIONS, def.position),
    pauseOnBlur: typeof src.pauseOnBlur === 'boolean' ? src.pauseOnBlur : def.pauseOnBlur,
  };
}

export function getWallpaperDataRoot(homeDir = os.homedir()) {
  return path.join(path.resolve(homeDir), '.orca-prism');
}

export function getWallpapersDir(homeDir = os.homedir()) {
  return path.join(getWallpaperDataRoot(homeDir), 'wallpapers');
}

export function assertNoSymlink(targetPath) {
  const resolved = path.resolve(targetPath);
  const parts = [];
  let cur = resolved;
  while (true) {
    parts.unshift(cur);
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  for (const p of parts) {
    try {
      const st = fs.lstatSync(p);
      if (st.isSymbolicLink()) {
        throw new Error(`Refusing symbolic link path: ${p}`);
      }
    } catch (err) {
      if (err && err.code === 'ENOENT') continue;
      if (err && err.message?.startsWith('Refusing symbolic link')) throw err;
    }
  }
  return resolved;
}

export function atomicWriteFileSync(filePath, content, encoding = 'utf8') {
  const resolved = assertNoSymlink(filePath);
  const dir = path.dirname(resolved);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  assertNoSymlink(dir);
  const tmp = path.join(
    dir,
    `.${path.basename(resolved)}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`
  );
  try {
    if (Buffer.isBuffer(content)) {
      fs.writeFileSync(tmp, content, { mode: 0o600, flag: 'wx' });
    } else {
      fs.writeFileSync(tmp, String(content), { encoding, mode: 0o600, flag: 'wx' });
    }
    fs.renameSync(tmp, resolved);
  } catch (err) {
    try {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    } catch {}
    throw err;
  }
}

export function ensureWallpaperDirs(homeDir = os.homedir()) {
  const root = getWallpaperDataRoot(homeDir);
  const wallpapersDir = getWallpapersDir(homeDir);
  assertNoSymlink(root);
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  assertNoSymlink(wallpapersDir);
  fs.mkdirSync(wallpapersDir, { recursive: true, mode: 0o700 });
  return { root, wallpapersDir };
}

export function resolveWallpaperFilePath(fileName, homeDir = os.homedir()) {
  if (typeof fileName !== 'string' || !/^[A-Za-z0-9._-]{1,128}$/.test(fileName)) return null;
  const wallpapersDir = getWallpapersDir(homeDir);
  const candidate = path.resolve(wallpapersDir, fileName);
  const rel = path.relative(path.resolve(wallpapersDir), candidate);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  assertNoSymlink(candidate);
  return candidate;
}

export function resolveSpectrumVideoPath(pkgRoot = PKG_ROOT) {
  const p = path.join(pkgRoot, 'assets', 'spectrum', 'Prism-Spectrum.mp4');
  try {
    return fs.existsSync(p) && fs.statSync(p).isFile() ? p : null;
  } catch {
    return null;
  }
}

export function readSpectrumPreviewDataUrl(pkgRoot = PKG_ROOT) {
  const p = path.join(pkgRoot, 'assets', 'spectrum', 'preview.jpg');
  try {
    if (!fs.existsSync(p)) return '';
    const bytes = fs.readFileSync(p);
    if (!bytes.length || bytes.length > 256 * 1024) return '';
    return 'data:image/jpeg;base64,' + bytes.toString('base64');
  } catch {
    return '';
  }
}

export function saveWallpaperBuffer({ buffer, name, mime, thumb = '', currentWallpaper }, homeDir = os.homedir()) {
  const normMime = String(mime || '').trim().toLowerCase();
  const isVideo = ALLOWED_VIDEO_MIMES.includes(normMime);
  const isImage = ALLOWED_IMAGE_MIMES.includes(normMime);
  if (!isVideo && !isImage) {
    throw new Error(`Unsupported media type: ${normMime || 'unknown'}`);
  }
  const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (!Buffer.isBuffer(buffer) || buffer.byteLength === 0 || buffer.byteLength > maxBytes) {
    throw new Error(`Media size must be between 1 B and ${Math.round(maxBytes / (1024 * 1024))} MB`);
  }

  ensureWallpaperDirs(homeDir);
  const wp = normalizeWallpaperConfig(currentWallpaper);
  const ext = MIME_TO_EXT[normMime];
  const digest = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 24);
  const fileName = `active-wallpaper-${digest}${ext}`;
  if (wp.library.length >= MAX_LIBRARY && !wp.library.some((x) => x.file === fileName)) {
    throw new Error('library-full');
  }
  const target = resolveWallpaperFilePath(fileName, homeDir);
  if (!target) throw new Error('Invalid wallpaper target path');
  atomicWriteFileSync(target, buffer);
  if (typeof thumb === 'string' && thumb.length <= 28000 && /^\/9j\/[A-Za-z0-9+/]+=*$/.test(thumb)) {
    atomicWriteFileSync(target + '.preview', Buffer.from(thumb, 'base64'));
  }

  const nextWallpaper = normalizeWallpaperConfig({
    ...wp,
    enabled: true,
    scene: '',
    kind: isVideo ? 'video' : 'image',
    file: fileName,
    name: sanitizeDisplayName(name) || fileName,
    mime: normMime,
    recent: [fileName, ...wp.recent.filter((x) => x !== fileName)],
  });
  return { fileName, target, wallpaper: nextWallpaper };
}

export function readWallpaperPreviews(wallpaper, homeDir = os.homedir()) {
  const wp = normalizeWallpaperConfig(wallpaper);
  const result = Object.create(null);
  for (const { file } of wp.library) {
    if (!/^active-wallpaper-[a-f0-9]+\.[a-z0-9]+$/.test(file)) continue;
    const full = resolveWallpaperFilePath(file + '.preview', homeDir);
    if (full && fs.existsSync(full) && fs.statSync(full).size <= 24000) {
      result[file] = 'data:image/jpeg;base64,' + fs.readFileSync(full).toString('base64');
    }
  }
  return result;
}

export function removeWallpaperFromLibrary(currentWallpaper, file, homeDir = os.homedir()) {
  const wp = normalizeWallpaperConfig(currentWallpaper);
  const target = file ?? wp.file;
  if (!wp.library.some((item) => item.file === target)) return wp;
  const isCurrent = target === wp.file;
  const next = normalizeWallpaperConfig({
    ...wp,
    ...(isCurrent ? { enabled: Boolean(wp.scene && wp.enabled), file: '', name: '', mime: '' } : {}),
    library: wp.library.filter((item) => item.file !== target),
    favorites: wp.favorites.filter((item) => item !== target),
    recent: wp.recent.filter((item) => item !== target),
  });
  if (/^active-wallpaper-[0-9a-f]+\.(png|jpg|webp|gif|avif|mp4|webm)$/.test(target)) {
    for (const name of [target, target + '.preview']) {
      const full = resolveWallpaperFilePath(name, homeDir);
      if (full && fs.existsSync(full)) {
        try {
          fs.unlinkSync(full);
        } catch {}
      }
    }
  }
  return next;
}

export function resolveActiveWallpaperDiskAsset(config, { homeDir = os.homedir(), pkgRoot = PKG_ROOT } = {}) {
  if (!config?.enabled) return null;
  const wp = normalizeWallpaperConfig(config?.wallpaper);
  if (!wp.enabled || wp.scene || !wp.file) return null;
  if (wp.file === SPECTRUM.file) {
    const filePath = resolveSpectrumVideoPath(pkgRoot);
    if (!filePath) return null;
    try {
      const st = fs.statSync(filePath);
      return {
        key: `${SPECTRUM.file}:${st.size}:${Math.trunc(st.mtimeMs)}`,
        file: SPECTRUM.file,
        filePath,
        mime: SPECTRUM.mime,
        size: st.size,
      };
    } catch {
      return null;
    }
  }
  const filePath = resolveWallpaperFilePath(wp.file, homeDir);
  if (!filePath) return null;
  try {
    const st = fs.statSync(filePath);
    if (!st.isFile() || st.size <= 0) return null;
    return {
      key: `${wp.file}:${st.size}:${Math.trunc(st.mtimeMs)}`,
      file: wp.file,
      filePath,
      mime: wp.mime,
      size: st.size,
    };
  } catch {
    return null;
  }
}
