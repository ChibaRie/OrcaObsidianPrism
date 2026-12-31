// SPDX-License-Identifier: GPL-3.0-only
// Orca Obsidian Prism — 静态/视频/内置风景壁纸前端运行时与媒体上传引擎
// Adapted from XiGuaOhh/codex-prism src/runtime/wallpaper-engine.js (GPL-3.0-only).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.__orcaPrismWallpaperRuntime = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const LAYER_ID = 'orca-prism-wallpaper-layer';
  const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']);
  const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm']);
  const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
  const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
  const SPECTRUM_FILE = '@spectrum';

  function mountWallpaperRuntime({
    doc = document,
    win = window,
    getScenes = () => globalThis.__orcaPrismWallpaperScenes,
    getSpectrumPoster = () => globalThis.__orcaPrismSpectrumPoster || '',
    onMediaChange = null,
  } = {}) {
    let layer = null;
    let mediaEl = null;
    let dimEl = null;
    let objectUrl = null;
    let ownsObjectUrl = false;
    let currentKind = 'none';
    let currentFile = '';
    let pauseOnBlur = true;
    let blurSaver = false;
    let deepSleep = true;
    let freezeOnScroll = false;
    let inputPriority = false;
    let scrolling = false;
    let typing = false;
    let activeEnabled = false;
    let destroyed = false;

    const cleanup = [];
    const listen = (t, type, fn, opts) => {
      t.addEventListener(type, fn, opts);
      cleanup.push(() => t.removeEventListener(type, fn, opts));
    };

    function syncVideoPlayback() {
      if (!mediaEl) return;
      const busy = (typing && inputPriority) || (scrolling && freezeOnScroll);
      const away = (pauseOnBlur || blurSaver) && (doc.hidden || !doc.hasFocus());
      const paused = Boolean(!activeEnabled || busy || away || (deepSleep && doc.hidden));
      mediaEl.__opPresentationPaused = paused;
      if (mediaEl.tagName !== 'VIDEO') return;
      if (paused) {
        try {
          mediaEl.pause();
        } catch {}
      } else if (mediaEl.paused) {
        try {
          Promise.resolve(mediaEl.play()).catch(() => {});
        } catch {}
      }
    }

    listen(doc, 'visibilitychange', syncVideoPlayback);
    listen(win, 'blur', syncVideoPlayback);
    listen(win, 'focus', syncVideoPlayback);

    function ensureLayer() {
      if (destroyed) return null;
      if (layer && layer.isConnected) return layer;
      layer = doc.getElementById(LAYER_ID);
      if (!layer) {
        layer = doc.createElement('div');
        layer.id = LAYER_ID;
        layer.setAttribute('aria-hidden', 'true');
        layer.setAttribute('data-orca-prism-ignore', '1');
        dimEl = doc.createElement('div');
        dimEl.className = 'op-wp-dim';
        layer.appendChild(dimEl);
        (doc.body || doc.documentElement).prepend(layer);
      } else {
        dimEl = layer.querySelector('.op-wp-dim');
      }
      return layer;
    }

    function getExternalMedia() {
      const domLayer = doc.getElementById(LAYER_ID);
      if (!domLayer) return null;
      return (
        domLayer.querySelector('.we-gallery-video') ||
        domLayer.querySelector('canvas.op-wp-media') ||
        (domLayer.getAttribute('data-we-owned') === '1' ? domLayer.querySelector('.op-wp-media') : null)
      );
    }

    function isExternalWallpaperActive() {
      return Boolean(win?.__orcaPrismEngineMedia || getExternalMedia());
    }

    function removeOwnedMediaOnly() {
      if (mediaEl) {
        try {
          if (typeof mediaEl.pause === 'function') mediaEl.pause();
        } catch {}
        mediaEl.remove();
        mediaEl = null;
      }
    }

    function removeLayer() {
      removeOwnedMediaOnly();
      if (layer) {
        layer.remove();
        layer = null;
      }
      dimEl = null;
    }

    function revokeUrl() {
      if (objectUrl && ownsObjectUrl) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {}
      }
      objectUrl = null;
      ownsObjectUrl = false;
    }

    function clearPresentation() {
      removeLayer();
      const rootEl = doc.documentElement;
      rootEl.removeAttribute('data-orca-prism-wallpaper');
      for (const prop of Array.from(rootEl.style)) {
        if (prop.startsWith('--op-wp-')) rootEl.style.removeProperty(prop);
      }
    }

    function apply(cfg) {
      if (destroyed) return;
      if (!cfg?.enabled) {
        activeEnabled = false;
        clearPresentation();
        onMediaChange?.(null);
        return;
      }
      const wp = cfg?.wallpaper && typeof cfg.wallpaper === 'object' ? cfg.wallpaper : {};
      pauseOnBlur = wp.pauseOnBlur !== false;
      blurSaver = Boolean(cfg?.blurSaver);
      deepSleep = cfg?.deepSleep !== false;
      freezeOnScroll = Boolean(cfg?.freezeOnScroll);
      inputPriority = Boolean(cfg?.inputPriority);

      const rootEl = doc.documentElement;
      const dim = Number.isFinite(Number(wp.dim)) ? Number(wp.dim) : 28;
      const blur = Number.isFinite(Number(wp.blur)) ? Number(wp.blur) : 3;
      const panelAlpha = Number.isFinite(Number(wp.panelAlpha)) ? Number(wp.panelAlpha) : 56;
      const bubbleAlpha = Number.isFinite(Number(wp.bubbleAlpha)) ? Number(wp.bubbleAlpha) : 54;
      const convOverlay = Number.isFinite(Number(wp.convOverlay)) ? Number(wp.convOverlay) : 18;

      rootEl.style.setProperty('--op-wp-dim', String(Math.max(0, Math.min(90, dim)) / 100));
      rootEl.style.setProperty('--op-wp-blur', `${Math.max(0, Math.min(24, blur))}px`);
      rootEl.style.setProperty('--op-wp-panel-alpha', String(Math.max(0, Math.min(100, panelAlpha)) / 100));
      rootEl.style.setProperty('--op-wp-bubble-alpha', String(Math.max(0, Math.min(100, bubbleAlpha)) / 100));
      rootEl.style.setProperty('--op-wp-conv-overlay', String(Math.max(0, Math.min(100, convOverlay)) / 100));
      rootEl.style.setProperty('--op-wp-fit', wp.fit === 'contain' ? 'contain' : 'cover');
      rootEl.style.setProperty('--op-wp-pos', wp.position || 'center');

      const useScene = Boolean(wp.scene);
      const ready = Boolean(wp.file && currentFile === wp.file && objectUrl && currentKind !== 'none');
      const isSpectrum = !useScene && wp.file === SPECTRUM_FILE;
      const poster = isSpectrum ? getSpectrumPoster() : '';
      const showPoster = Boolean(isSpectrum && !ready && poster);
      const builtInActive = Boolean(cfg?.enabled && wp.enabled && (useScene || ready || showPoster));
      const externalActive = Boolean(cfg?.enabled && isExternalWallpaperActive());
      activeEnabled = builtInActive;
      rootEl.setAttribute('data-orca-prism-wallpaper', builtInActive || externalActive ? '1' : '0');

      if (!builtInActive) {
        if (externalActive) {
          // Wallpaper Engine 独立播放中：保留 WE 壁纸层与 data-orca-prism-wallpaper="1"，仅同步清晰度与清理内置媒体
          removeOwnedMediaOnly();
          const weLayer = doc.getElementById(LAYER_ID);
          if (weLayer) {
            weLayer.setAttribute('data-we-owned', '1');
            weLayer.toggleAttribute('data-sharp', blur === 0);
          }
          if (layer === weLayer) {
            layer = null;
            dimEl = null;
          }
          onMediaChange?.(getExternalMedia());
          return;
        }
        removeLayer();
        onMediaChange?.(null);
        return;
      }

      const hostLayer = ensureLayer();
      if (!hostLayer) return;
      hostLayer.toggleAttribute('data-sharp', blur === 0);

      const wantTag = !useScene && ready && currentKind === 'video' ? 'VIDEO' : 'IMG';
      if (!mediaEl || mediaEl.tagName !== wantTag) {
        try {
          mediaEl?.pause?.();
        } catch {}
        mediaEl?.remove();
        mediaEl = doc.createElement(wantTag === 'VIDEO' ? 'video' : 'img');
        mediaEl.className = 'op-wp-media';
        if (wantTag === 'IMG') {
          mediaEl.alt = '';
        } else {
          mediaEl.muted = true;
          mediaEl.loop = true;
          mediaEl.preload = 'auto';
          mediaEl.playsInline = true;
        }
        hostLayer.insertBefore(mediaEl, dimEl || null);
      }

      const key = wp.scene || wp.file;
      const mediaSrc = showPoster ? poster : objectUrl;
      if (mediaEl.dataset.source !== key || (!useScene && mediaEl.src !== mediaSrc)) {
        mediaEl.dataset.source = key;
        if (wantTag === 'VIDEO') {
          if (isSpectrum && poster) mediaEl.poster = poster;
          else mediaEl.removeAttribute('poster');
        }
        if (useScene) {
          const scenesApi = getScenes();
          mediaEl.src = scenesApi?.renderSceneDataUrl?.(wp.scene, true, doc) || '';
        } else {
          mediaEl.src = mediaSrc || '';
        }
      }
      syncVideoPlayback();
      onMediaChange?.(mediaEl);
    }

    function setMediaUrl(url, mime, file, cfg, { own = true } = {}) {
      if (destroyed) return;
      revokeUrl();
      currentFile = String(file || '');
      const normMime = String(mime || '').toLowerCase();
      if (!url) {
        currentKind = 'none';
        if (cfg) apply(cfg);
        return;
      }
      if (ALLOWED_VIDEO_TYPES.has(normMime)) currentKind = 'video';
      else if (ALLOWED_IMAGE_TYPES.has(normMime)) currentKind = 'image';
      else {
        currentKind = 'none';
        if (cfg) apply(cfg);
        return;
      }
      objectUrl = url;
      ownsObjectUrl = own;
      if (cfg) apply(cfg);
    }

    function setMediaBase64Chunks(chunks, mime, file, cfg) {
      if (destroyed) return;
      if (!Array.isArray(chunks) || !chunks.length) {
        setMediaUrl(null, '', file, cfg);
        return;
      }
      const normMime = String(mime || '').toLowerCase();
      const parts = chunks.map((b64) => {
        if (typeof Uint8Array.fromBase64 === 'function') {
          return Uint8Array.fromBase64(b64);
        }
        const bin = atob(b64);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);
        return arr;
      });
      const blob = new Blob(parts, { type: normMime });
      setMediaUrl(URL.createObjectURL(blob), normMime, file, cfg, { own: true });
    }

    function getPreviewUrl(file) {
      return file && file === currentFile ? objectUrl : null;
    }

    async function validateMediaFile(file) {
      if (!file) throw new Error('未选择文件');
      const mime = String(file.type || '').toLowerCase();
      const isVideo = ALLOWED_VIDEO_TYPES.has(mime);
      const isImage = ALLOWED_IMAGE_TYPES.has(mime);
      if (!isVideo && !isImage) {
        throw new Error('仅支持 PNG / JPG / WebP / GIF / AVIF / MP4 / WebM');
      }
      const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
      if (file.size <= 0 || file.size > maxBytes) {
        throw new Error(`文件大小需不超过 ${Math.round(maxBytes / (1024 * 1024))} MB`);
      }
      const url = URL.createObjectURL(file);
      const source = doc.createElement(isImage ? 'img' : 'video');
      let timer;
      try {
        if (isImage) {
          source.src = url;
          await source.decode();
          if (!source.naturalWidth || source.naturalWidth * source.naturalHeight > 60_000_000) {
            throw new Error('图片像素超过 6000 万上限');
          }
        } else {
          source.muted = true;
          await new Promise((resolve, reject) => {
            timer = setTimeout(() => reject(new Error('视频解码超时')), 10000);
            source.onloadeddata = resolve;
            source.onerror = () => reject(new Error('视频格式无法解码'));
            source.src = url;
          });
        }
        const cv = doc.createElement('canvas');
        cv.width = 192;
        cv.height = 108;
        const width = source.naturalWidth || source.videoWidth;
        const height = source.naturalHeight || source.videoHeight;
        const scale = Math.max(cv.width / width, cv.height / height);
        cv.getContext('2d').drawImage(source, (192 - width * scale) / 2, (108 - height * scale) / 2, width * scale, height * scale);
        const thumb = cv.toDataURL('image/jpeg', 0.65).split(',')[1];
        return { mime, kind: isVideo ? 'video' : 'image', thumb };
      } finally {
        clearTimeout(timer);
        source.removeAttribute('src');
        URL.revokeObjectURL(url);
      }
    }

    function arrayBufferToBase64(buf) {
      const bytes = new Uint8Array(buf);
      const chunk = 0x8000;
      const parts = [];
      for (let i = 0; i < bytes.length; i += chunk) {
        parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunk)));
      }
      return btoa(parts.join(''));
    }

    async function uploadMediaFile(file, sendHost) {
      const { mime, kind, thumb } = await validateMediaFile(file);
      const ab = await file.arrayBuffer();
      const b64 = arrayBufferToBase64(ab);
      const chunkSize = 200_000;
      const totalChunks = Math.ceil(b64.length / chunkSize);
      const uploadId = `wp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      if (
        !sendHost({
          type: 'wallpaperStart',
          thumb,
          id: uploadId,
          name: String(file.name || `wallpaper.${kind === 'video' ? 'mp4' : 'png'}`).slice(0, 128),
          mime,
          totalChunks,
        })
      ) {
        throw new Error('offline');
      }
      for (let i = 0; i < totalChunks; i += 1) {
        sendHost({
          type: 'wallpaperChunk',
          id: uploadId,
          index: i,
          data: b64.slice(i * chunkSize, (i + 1) * chunkSize),
        });
      }
      sendHost({ type: 'wallpaperCommit', id: uploadId });
      return { mime, kind };
    }

    function setTyping(v) {
      const next = Boolean(v);
      if (typing === next) return;
      typing = next;
      if (inputPriority) syncVideoPlayback();
    }

    function setScrolling(v) {
      const next = Boolean(v);
      if (scrolling === next) return;
      scrolling = next;
      if (freezeOnScroll) syncVideoPlayback();
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      for (const fn of cleanup.splice(0)) {
        try {
          fn();
        } catch {}
      }
      clearPresentation();
      revokeUrl();
    }

    return {
      apply,
      setMediaUrl,
      setMediaBase64Chunks,
      getPreviewUrl,
      uploadMediaFile,
      setTyping,
      setScrolling,
      get media() {
        if (activeEnabled) return mediaEl;
        return isExternalWallpaperActive() ? getExternalMedia() : null;
      },
      get active() {
        return activeEnabled || isExternalWallpaperActive();
      },
      destroy,
    };
  }

  return {
    LAYER_ID,
    SPECTRUM_FILE,
    ALLOWED_IMAGE_TYPES,
    ALLOWED_VIDEO_TYPES,
    MAX_IMAGE_BYTES,
    MAX_VIDEO_BYTES,
    mountWallpaperRuntime,
  };
});
