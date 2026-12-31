import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectCdp, listOrcaPages, readOrcaCdpPort, summarizeCdpError } from './cdp-client.mjs';
import { createCcProQuotaService } from './cc-pro-quota-service.mjs';
import { createConnectivityService } from './connectivity-service.mjs';
import { LOCAL_CONFIG_PATH, readLocalConfig } from './local-config.mjs';
import { createQuotaService } from './quota-service.mjs';
import { configureHostAliases, createLocalSessionKvScanner } from './session-kv-service.mjs';
import { POWERSHELL_UTF8 } from './shortcuts.mjs';
import {
  ALLOWED_IMAGE_MIMES,
  ALLOWED_VIDEO_MIMES,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  createDefaultWallpaperConfig,
  getWallpaperDataRoot,
  normalizeWallpaperConfig,
  readSpectrumPreviewDataUrl,
  readWallpaperPreviews,
  removeWallpaperFromLibrary,
  resolveActiveWallpaperDiskAsset,
  saveWallpaperBuffer,
} from './wallpaper-store.mjs';
import { createEngine as createWallpaperEngine } from './wallpaper-engine/service.mjs';

const ROOT_DIR = fileURLToPath(new URL('../', import.meta.url));
export const CONFIG_PATH = path.join(ROOT_DIR, 'config.json');
export const USER_CONFIG_PATH = path.join(ROOT_DIR, 'user-config.state.json');
export const DAEMON_SCRIPT = fileURLToPath(import.meta.url);
export const DAEMON_VERSION = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')).version;
export const PID_PATH = path.join(ROOT_DIR, '.daemon.pid');
const LOG_PATH = path.join(ROOT_DIR, 'daemon.log');
const LOG_LIMIT = 256 * 1024;
const CONFIG_BINDING = '__orcaPrismSaveConfig';
export const REFRESH_QUOTA_BINDING = '__orcaPrismRefreshQuota';
export const CHECK_CONNECTIVITY_BINDING = '__orcaPrismCheckConnectivity';
export const SYNC_CLOUD_SESSIONS_BINDING = '__orcaPrismSyncCloudSessions';
export const HOST_CALL_BINDING = '__orcaPrismHostCall';
const SOURCE_URL = 'orca-prism-injected.js';
const DEFAULT_MANIFEST = {
  css: ['src/orca-prism.css'],
  scripts: [
    'vendor/motion-engine.js', 'vendor/prism-rim-canvas.js', 'vendor/dual-mascot-rig.js',
    'vendor/smooth-caret.js', 'vendor/vial-core.js', 'src/orca-runtime.js',
  ],
};
export const DEFAULT_CONFIG = {
  enabled: true,
  surfacePreset: 'auto',
  ambientIntensity: 1,
  auraStyle: 'vivid',
  accentTone: 'follow',
  cornerStyle: 'balanced',
  motionLevel: 'ultra',
  periodicPickerMode: 'standard',
  effortSlider: true,
  convAura: true,
  convRipple: false,
  streamChoreography: true,
  codeFolding: true,
  turnNavigation: true,
  prismRim: true,
  glassSurface: true,
  smoothCaret: true,
  telemetryBar: true,
  modelBadge: true,
  compactAdvisor: true,
  mascot: 'r:c1,w1',
  mascotDock: 'composer',
  habitatMode: 'auto',
  showControlPill: true,
  autoTint: true,
  immersiveTitle: true,
  titleStyle: 'veil',
  liquidGlass: true,
  glassStrength: 58,
  bubbleStyle: 'prism',
  uiFont: 'default',
  codeFont: 'default',
  codeLigatures: true,
  performanceMode: false,
  reduceHostMotion: false,
  blurSaver: true,
  freezeOnScroll: true,
  inputPriority: true,
  deepSleep: true,
  language: 'auto',
  dockWidth: 424,
  keepOpen: false,
  hiddenTabs: [],
  wallpaper: createDefaultWallpaperConfig(),
};

function log(msg) {
  const line = '[' + new Date().toISOString() + '] ' + msg;
  try {
    fs.appendFileSync(LOG_PATH, line + '\n', 'utf8');
    if (fs.statSync(LOG_PATH).size > LOG_LIMIT) {
      const bytes = fs.readFileSync(LOG_PATH);
      const start = bytes.indexOf(10, bytes.length - LOG_LIMIT / 2);
      fs.writeFileSync(LOG_PATH, bytes.subarray(start < 0 ? bytes.length : start + 1));
    }
  } catch {}
  if (process.argv.some((arg) => ['--once', '--foreground', '--teardown'].includes(arg))) console.log(line);
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

// 递归合并纯对象字段，避免缺字段更新冲掉已有嵌套偏好
function mergeConfigObjects(base, patch) {
  const out = isPlainObject(base) ? { ...base } : {};
  if (!isPlainObject(patch)) return out;
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (isPlainObject(value) && isPlainObject(out[key])) {
      out[key] = mergeConfigObjects(out[key], value);
    } else {
      out[key] = isPlainObject(value) ? mergeConfigObjects({}, value) : value;
    }
  }
  return out;
}

function readJsonObject(filePath) {
  if (!filePath) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return isPlainObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function resolveUserConfigPath(configPath, userConfigPath) {
  if (userConfigPath !== undefined) return userConfigPath;
  // 仅传入默认模板路径时自动绑定 user-config.state.json；传入自定义单路径时保持旧单测向后兼容
  return path.resolve(configPath) === path.resolve(CONFIG_PATH) ? USER_CONFIG_PATH : null;
}

export function readConfig(configPath = CONFIG_PATH, userConfigPath = undefined) {
  const resolvedUserPath = resolveUserConfigPath(configPath, userConfigPath);
  let merged = mergeConfigObjects({}, DEFAULT_CONFIG);
  const templateCfg = readJsonObject(configPath);
  if (templateCfg) merged = mergeConfigObjects(merged, templateCfg);
  const userCfg = readJsonObject(resolvedUserPath);
  if (userCfg) merged = mergeConfigObjects(merged, userCfg);
  return merged;
}

export function saveConfig(next, configPath = CONFIG_PATH, userConfigPath = undefined) {
  if (!isPlainObject(next)) return null;
  const resolvedUserPath = resolveUserConfigPath(configPath, userConfigPath);
  const targetPath = resolvedUserPath || configPath;
  const merged = mergeConfigObjects(readConfig(configPath, resolvedUserPath), next);
  const tmp = targetPath + '.' + process.pid + '.tmp';
  try {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(merged, null, 2) + '\n', 'utf8');
    fs.renameSync(tmp, targetPath);
    return merged;
  } catch {
    try { fs.rmSync(tmp, { force: true }); } catch {}
    log('[warn] 保存用户配置失败: ' + path.basename(targetPath));
    return null;
  }
}

// Native plugin tokens are inline on <html>. A manual Prism choice must override them
// without mutating Orca's saved preferences. Standalone installs retain the CSS fallback.
function readThemeStyles() {
  const dir = path.resolve(ROOT_DIR, '../obsidian-prism-themes/themes');
  if (!fs.existsSync(dir)) return '';
  return fs.readdirSync(dir).filter((name) => /^prism-[a-z]+\.json$/.test(name)).map((name) => {
    const { base, tokens } = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
    if (!['dark', 'light'].includes(base)) throw new Error('Invalid theme base: ' + name);
    const declarations = Object.entries(tokens).map(([key, value]) => {
      if (!/^--[a-z0-9-]+$/.test(key) || !/^#(?:[a-f0-9]{6}|[a-f0-9]{8})$/i.test(value)) throw new Error('Invalid theme token: ' + key);
      return key + ':' + value + ' !important;';
    });
    const preset = name.slice('prism-'.length, -'.json'.length) + '-' + base;
    return 'html[data-orca-prism="1"][data-orca-prism-surface="' + preset + '"]{' + declarations.join('') + '}';
  }).join('\n');
}

let themeStyles;
function readBundle(rootDir) {
  const manifestPath = path.join(rootDir, 'src', 'bundle-manifest.json');
  let raw;
  try {
    raw = fs.readFileSync(manifestPath, 'utf8');
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const manifest = raw === undefined ? DEFAULT_MANIFEST : JSON.parse(raw.replace(/^\uFEFF/, ''));
  const readAssets = (files) => files.map((file) => fs.readFileSync(path.join(rootDir, file), 'utf8'));
  const css = readAssets(manifest.css);
  if (manifest.nativeThemes) css.push(themeStyles ??= readThemeStyles());
  const scripts = readAssets(manifest.scripts);
  const hash = createHash('sha256').update(JSON.stringify([raw ?? manifest, css, scripts])).digest('hex').slice(0, 12);
  return { css: css.join('\n'), scripts, hash };
}

const localConfig = readLocalConfig();
const runtimeHostAliases = {
  cloudAliases: localConfig.cloudHostAliases,
  localAliases: localConfig.localHostAliases,
};
configureHostAliases(runtimeHostAliases);

function sanitizeConfigForBrowser(cfg) {
  if (!isPlainObject(cfg)) return {};
  const copy = { ...cfg };
  // ccProProxyUrl 仅供本机守护进程后端直连代理使用，绝不注入渲染进程（避免暴露代理认证信息）
  delete copy.ccProProxyUrl;
  return copy;
}

export function buildInjectionBundle({
  rootDir = ROOT_DIR,
  config = readConfig(path.join(rootDir, 'config.json'), path.join(rootDir, 'user-config.state.json')),
  telemetry = null,
  hostAliases = runtimeHostAliases,
  bundle = readBundle(rootDir),
} = {}) {
  const safeCfg = sanitizeConfigForBrowser(config);
  const thumbs = readWallpaperPreviews(safeCfg.wallpaper);
  const spectrumPoster = readSpectrumPreviewDataUrl(rootDir);
  return [
    ';window.__orcaPrismTeardown?.();',
    'window.__orcaPrismVersion = ' + JSON.stringify(DAEMON_VERSION) + ';',
    'window.__orcaPrismCssText = ' + JSON.stringify(bundle.css) + ';',
    'window.__orcaPrismInitialConfig = ' + JSON.stringify(safeCfg) + ';',
    'window.__orcaPrismHostAliases = ' + JSON.stringify(hostAliases) + ';',
    'window.__orcaPrismInitialTelemetry = ' + JSON.stringify(telemetry) + ';',
    'window.__orcaPrismLocalTelemetry = window.__orcaPrismInitialTelemetry;',
    'window.__orcaPrismWallpaperThumbs = ' + JSON.stringify(thumbs) + ';',
    'window.__orcaPrismSpectrumPoster = ' + JSON.stringify(spectrumPoster) + ';',
    ...bundle.scripts,
    'window.__orcaPrismBundleHash = ' + JSON.stringify(bundle.hash) + ';',
    ';({ ok: true, version: window.__orcaPrismVersion, hash: window.__orcaPrismBundleHash });',
  ].join('\n;\n') + '\n//# sourceURL=' + SOURCE_URL;
}

const attachedSessions = new Map();
const pendingWallpaperUploads = new WeakMap();
const wallpaperEngineService = createWallpaperEngine(getWallpaperDataRoot());

function getEngineEntry(session) {
  if (session._weEntry) return session._weEntry;
  const entry = {
    ready: true,
    attaching: false,
    session: {
      get closed() {
        return Boolean(session.client?.closed);
      },
      evaluate: (expr) => evaluate(session.client, expr),
      wallpaperURL: ({ file, size, mime }) => session.client.createFileBlobUrl(file, size, mime),
    },
  };
  session._weEntry = entry;
  return entry;
}

async function deliverWallpaperAssetToSession(session, cfg = readConfig()) {
  if (!session?.client || session.client.closed) return;
  const asset = resolveActiveWallpaperDiskAsset(cfg, { pkgRoot: ROOT_DIR });
  if (!asset) {
    if (session.pushedWallpaperKey) {
      session.pushedWallpaperKey = '';
      await evaluate(session.client, 'window.__orcaPrismApplyWallpaperMedia?.(null, "", "");').catch(() => {});
    }
    return;
  }
  if (session.pushedWallpaperKey === asset.key) return;
  try {
    const blobUrl = await session.client.createFileBlobUrl(asset.filePath, asset.size, asset.mime);
    await evaluate(
      session.client,
      `window.__orcaPrismApplyWallpaperMedia?.(${JSON.stringify(blobUrl)}, ${JSON.stringify(asset.mime)}, ${JSON.stringify(asset.file)});`
    );
    session.pushedWallpaperKey = asset.key;
    return;
  } catch {
    // 降级为分片 base64 传输
  }
  try {
    const bytes = fs.readFileSync(asset.filePath);
    await evaluate(session.client, 'window.__orcaPrismIncomingWpChunks = []; true;');
    const chunkBytes = 150_000;
    for (let offset = 0; offset < bytes.length; offset += chunkBytes) {
      const part = bytes.subarray(offset, offset + chunkBytes).toString('base64');
      await evaluate(session.client, 'window.__orcaPrismIncomingWpChunks.push(' + JSON.stringify(part) + '); true;');
    }
    await evaluate(
      session.client,
      `window.__orcaPrismApplyWallpaperChunks?.(window.__orcaPrismIncomingWpChunks, ${JSON.stringify(asset.mime)}, ${JSON.stringify(asset.file)}); delete window.__orcaPrismIncomingWpChunks;`
    );
    session.pushedWallpaperKey = asset.key;
  } catch (err) {
    log('[warn] 壁纸媒体传输失败: ' + err.message);
  }
}

async function broadcastWallpaperUpdate(cfg, { syncConfig = true } = {}) {
  const safeCfg = sanitizeConfigForBrowser(cfg);
  const thumbs = readWallpaperPreviews(safeCfg.wallpaper);
  const thumbsJson = JSON.stringify(thumbs);
  const wpJson = JSON.stringify(safeCfg.wallpaper);
  await Promise.allSettled([...attachedSessions.values()].map(async (session) => {
    try {
      await evaluate(
        session.client,
        `window.__orcaPrismUpdateWallpaperThumbs?.(${thumbsJson});` +
          (syncConfig ? `window.__orcaPrismUpdateConfig?.({ wallpaper: ${wpJson} }, { persist: false });` : '')
      );
      await deliverWallpaperAssetToSession(session, cfg);
    } catch {}
  }));
}

function handleHostCall(session, rawPayload) {
  let msg;
  try {
    msg = JSON.parse(String(rawPayload || ''));
  } catch {
    return;
  }
  const type = String(msg?.type || '');
  if (!type) return;

  if (type === 'engineGallery') {
    Promise.resolve(wallpaperEngineService.open(getEngineEntry(session))).catch(() => {});
    return;
  }

  if (type === 'enginePreferences') {
    wallpaperEngineService.save(getEngineEntry(session), msg);
    return;
  }

  if (type === 'requestWallpaperSync') {
    const cfg = readConfig();
    session.pushedWallpaperKey = '';
    deliverWallpaperAssetToSession(session, cfg).catch(() => {});
    return;
  }

  if (type === 'wallpaperClear') {
    const cur = readConfig();
    const nextWp = removeWallpaperFromLibrary(cur.wallpaper, msg.file);
    const saved = saveConfig({ wallpaper: nextWp });
    if (saved) broadcastWallpaperUpdate(saved).catch(() => {});
    return;
  }

  if (type === 'wallpaperStart') {
    const id = String(msg.id || '').slice(0, 64);
    const mime = String(msg.mime || '').toLowerCase();
    const totalChunks = Number(msg.totalChunks);
    const allowed = ALLOWED_IMAGE_MIMES.includes(mime) || ALLOWED_VIDEO_MIMES.includes(mime);
    const maxBytes = ALLOWED_VIDEO_MIMES.includes(mime) ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    const maxChunks = Math.ceil((maxBytes * 1.4) / 200_000) + 4;
    if (!id || !allowed || !Number.isInteger(totalChunks) || totalChunks <= 0 || totalChunks > maxChunks) {
      evaluate(session.client, 'window.__orcaPrismWallpaperError?.("invalid");').catch(() => {});
      return;
    }
    pendingWallpaperUploads.set(session, {
      id,
      name: String(msg.name || 'wallpaper').slice(0, 128),
      mime,
      thumb: typeof msg.thumb === 'string' ? msg.thumb : '',
      totalChunks,
      chunks: new Array(totalChunks),
      received: 0,
    });
    return;
  }

  if (type === 'wallpaperChunk') {
    const upload = pendingWallpaperUploads.get(session);
    const idx = Number(msg.index);
    if (!upload || upload.id !== msg.id || !Number.isInteger(idx) || idx < 0 || idx >= upload.totalChunks) return;
    if (typeof msg.data !== 'string' || msg.data.length > 260_000) return;
    if (upload.chunks[idx] === undefined) upload.received += 1;
    upload.chunks[idx] = msg.data;
    return;
  }

  if (type === 'wallpaperCommit') {
    const upload = pendingWallpaperUploads.get(session);
    pendingWallpaperUploads.delete(session);
    if (!upload || upload.id !== msg.id || upload.received !== upload.totalChunks) {
      evaluate(session.client, 'window.__orcaPrismWallpaperError?.("incomplete");').catch(() => {});
      return;
    }
    try {
      const buffer = Buffer.from(upload.chunks.join(''), 'base64');
      const cur = readConfig();
      const { wallpaper } = saveWallpaperBuffer({
        buffer,
        name: upload.name,
        mime: upload.mime,
        thumb: upload.thumb,
        currentWallpaper: cur.wallpaper,
      });
      const saved = saveConfig({ enabled: true, wallpaper });
      if (saved) broadcastWallpaperUpdate(saved).catch(() => {});
    } catch (err) {
      const reason = err?.message === 'library-full' ? 'full' : 'failed';
      evaluate(session.client, `window.__orcaPrismWallpaperError?.(${JSON.stringify(reason)});`).catch(() => {});
    }
  }
}
const ccProQuotaService = createCcProQuotaService({
  userConfigPath: USER_CONFIG_PATH,
  localConfigPath: LOCAL_CONFIG_PATH,
});
const quotaService = createQuotaService({
  endpoint: localConfig.telemetryEndpoint,
  ccProService: ccProQuotaService,
});
const connectivityService = createConnectivityService({
  cloudUrl: localConfig.cloudHealthUrl,
  cloudLabel: localConfig.cloudLabel,
});
const localSessionKvScanner = createLocalSessionKvScanner();
const LOCAL_KV_INTERVAL = 6_000;
let manualRefreshInFlight = null;
let cloudSyncInFlight = null;
let connectivityInFlight = null;

function computeLocalKvDigest(localSessions) {
  if (!Array.isArray(localSessions) || !localSessions.length) return '';
  return localSessions
    .map((r) => `${r.id}|${r.rawId || ''}|${r.turns}|${r.cumHitPct}|${r.lastHitPct}|${r.cacheReadTokens ?? ''}|${r.cacheCreationTokens ?? ''}|${r.lastContextTokens}|${r.contextLimit || 0}|${r.lastActiveMs || 0}|${(r.orcaSessionIds || []).join(',')}`)
    .join(';');
}

function attachSessionCatalog(baseTelemetry, localSessions) {
  if (!baseTelemetry || typeof baseTelemetry !== 'object') return baseTelemetry;
  const local = Array.isArray(localSessions) ? localSessions : localSessionKvScanner.scanLocalSessions();
  const now = Date.now();
  const cloudUpdatedAt = Number.isFinite(baseTelemetry.cloudUpdatedAt)
    ? baseTelemetry.cloudUpdatedAt
    : Number.isFinite(baseTelemetry.updatedAt) && baseTelemetry.source === 'telemetry-api'
    ? baseTelemetry.updatedAt
    : 0;
  return {
    ...baseTelemetry,
    sessionCatalog: {
      local,
      cloud: Array.isArray(baseTelemetry.cloudSessions) ? baseTelemetry.cloudSessions : [],
      global7dCacheHitPct: Number.isFinite(baseTelemetry.global7dCacheHitPct) ? baseTelemetry.global7dCacheHitPct : null,
      localUpdatedAt: now,
      cloudUpdatedAt,
      updatedAt: now,
    },
  };
}

async function evaluate(client, expression) {
  const res = await client.send('Runtime.evaluate', { expression, returnByValue: true }, 15_000);
  const details = res?.exceptionDetails;
  if (details) {
    const summary = summarizeCdpError(details.exception?.description || details.text);
    throw new Error('Prism 页面脚本执行异常' + (summary ? '：' + summary : ''));
  }
  return res?.result?.value;
}

async function broadcastRefreshState(state, sessions = attachedSessions) {
  const expr = 'window.__orcaPrismQuotaRefreshState?.(' + JSON.stringify(state) + ');';
  await Promise.allSettled([...sessions.values()].map(async (session) => {
    try {
      await evaluate(session.client, expr);
    } catch {}
  }));
}

export function triggerManualQuotaRefresh({ service = quotaService, sessions = attachedSessions } = {}) {
  if (manualRefreshInFlight) {
    // 单飞进行中再次点击，同步确保当前窗口保持刷新中状态
    broadcastRefreshState({ refreshing: true, error: null }, sessions).catch(() => {});
    return manualRefreshInFlight;
  }

  manualRefreshInFlight = (async () => {
    await broadcastRefreshState({ refreshing: true, error: null }, sessions);
    const result = await service.refreshQuotaNow();
    const local = localSessionKvScanner.scanLocalSessions();
    const payload = attachSessionCatalog(result.snapshot, local);
    const digest = computeLocalKvDigest(local);
    const now = Date.now();
    const state = {
      refreshing: false,
      ok: result.ok,
      error: result.error,
      refreshedAt: now,
    };
    const nextJson = JSON.stringify(payload);
    const stateJson = JSON.stringify(state);
    await Promise.allSettled([...sessions.values()].map(async (session) => {
      try {
        await evaluate(
          session.client,
          'window.__orcaPrismLocalTelemetry = ' + nextJson + ';'
          + 'window.__orcaPrismPushTelemetry?.(window.__orcaPrismLocalTelemetry);'
          + 'window.__orcaPrismQuotaRefreshState?.(' + stateJson + ');'
        );
        session.lastLocalKvAt = now;
        session.lastLocalKvDigest = digest;
      } catch {}
    }));
    if (result.ok) {
      log('[ok] 手动刷新远端全池配额成功 (quotaFetchedAt=' + (payload?.quotaFetchedAt || 'unknown') + ')');
    } else {
      log('[warn] 手动刷新远端额度失败（已保留上次有效快照）: ' + result.error);
    }
    return { ...result, snapshot: payload };
  })().finally(() => {
    manualRefreshInFlight = null;
  });

  return manualRefreshInFlight;
}

/**
 * 按需轻量同步云端缓存会话快照（仅请求 ?live=0，零上游查额与 AI 额度消耗，内置单飞与最小间隔防抖）
 */
export function triggerCloudSessionsSync({ service = quotaService, sessions = attachedSessions, force = false } = {}) {
  if (cloudSyncInFlight) return cloudSyncInFlight;
  cloudSyncInFlight = (async () => {
    const res = await service.refreshCachedSnapshot({ minIntervalMs: 15_000, force: Boolean(force) });
    if (!res?.snapshot || res.skipped) return res;
    const local = localSessionKvScanner.scanLocalSessions();
    const payload = attachSessionCatalog(res.snapshot, local);
    const digest = computeLocalKvDigest(local);
    const now = Date.now();
    const nextJson = JSON.stringify(payload);
    await Promise.allSettled([...sessions.values()].map(async (session) => {
      try {
        await evaluate(
          session.client,
          'window.__orcaPrismLocalTelemetry = ' + nextJson + ';'
          + 'window.__orcaPrismPushTelemetry?.(window.__orcaPrismLocalTelemetry);'
        );
        session.telemetryPushed = true;
        session.lastLocalKvAt = now;
        session.lastLocalKvDigest = digest;
      } catch {}
    }));
    return { ...res, snapshot: payload };
  })().finally(() => {
    cloudSyncInFlight = null;
  });
  return cloudSyncInFlight;
}

async function broadcastConnectivityState(state, sessions = attachedSessions) {
  const expr = 'window.__orcaPrismConnectivityState?.(' + JSON.stringify(state) + ');';
  await Promise.allSettled([...sessions.values()].map(async (session) => {
    try {
      await evaluate(session.client, expr);
    } catch {}
  }));
}

export function triggerConnectivityCheck({ service = connectivityService, sessions = attachedSessions } = {}) {
  if (connectivityInFlight) {
    broadcastConnectivityState({ checking: true }, sessions).catch(() => {});
    return connectivityInFlight;
  }

  connectivityInFlight = (async () => {
    await broadcastConnectivityState({ checking: true }, sessions);
    const result = await service.checkNow();
    await broadcastConnectivityState({ checking: false, ...result }, sessions);
    return result;
  })().finally(() => {
    connectivityInFlight = null;
  });

  return connectivityInFlight;
}

async function attach(target, keepSession) {
  const client = await connectCdp(target.webSocketDebuggerUrl);
  const session = { client, wsUrl: target.webSocketDebuggerUrl, lastLocalKvAt: 0, lastLocalKvDigest: '', telemetryPushed: false };
  try {
    if (keepSession) {
      const { frameTree } = await client.send('Page.getFrameTree');
      const mainFrameId = frameTree.frame.id;
      let mainContextId = null;
      client.on('Runtime.executionContextCreated', ({ context }) => {
        if (context.auxData?.isDefault && context.auxData.frameId === mainFrameId) mainContextId = context.id;
      });
      client.on('Runtime.executionContextDestroyed', ({ executionContextId }) => {
        if (mainContextId === executionContextId) mainContextId = null;
      });
      client.on('Runtime.executionContextsCleared', () => { mainContextId = null; });
      client.on('Runtime.bindingCalled', (params) => {
        // Runtime.addBinding also exposes functions to embedded web and plugin frames.
        if (mainContextId == null || params.executionContextId !== mainContextId) return;
        if (params.name === CONFIG_BINDING) {
          try {
            const parsed = JSON.parse(params.payload);
            if (parsed && typeof parsed === 'object' && parsed.wallpaper) {
              parsed.wallpaper = normalizeWallpaperConfig(parsed.wallpaper);
            }
            const saved = saveConfig(parsed);
            if (saved) deliverWallpaperAssetToSession(session, saved).catch(() => {});
          } catch {}
          return;
        }
        if (params?.name === HOST_CALL_BINDING) {
          handleHostCall(session, params.payload);
          return;
        }
        if (params?.name === REFRESH_QUOTA_BINDING) {
          triggerManualQuotaRefresh().catch((err) => {
            log('[warn] 手动刷新额度回调异常: ' + err.message);
          });
          return;
        }
        if (params?.name === CHECK_CONNECTIVITY_BINDING) {
          triggerConnectivityCheck().catch((err) => {
            log('[warn] 双链路连接探测回调异常: ' + err.message);
          });
          return;
        }
        if (params?.name === SYNC_CLOUD_SESSIONS_BINDING) {
          let force = false;
          try { force = Boolean(JSON.parse(params.payload || '{}')?.force); } catch {}
          triggerCloudSessionsSync({ force }).catch((err) => {
            log('[warn] 按需同步云端会话缓存异常: ' + err.message);
          });
        }
      });
      await client.send('Runtime.enable');
      await client.send('Runtime.addBinding', { name: CONFIG_BINDING });
      await client.send('Runtime.addBinding', { name: REFRESH_QUOTA_BINDING });
      await client.send('Runtime.addBinding', { name: CHECK_CONNECTIVITY_BINDING });
      await client.send('Runtime.addBinding', { name: SYNC_CLOUD_SESSIONS_BINDING });
      await client.send('Runtime.addBinding', { name: HOST_CALL_BINDING });
      client.onClose = () => {
        if (attachedSessions.get(target.id) === session) attachedSessions.delete(target.id);
      };
      attachedSessions.set(target.id, session);
    }
    return session;
  } catch (err) {
    client.close();
    throw err;
  }
}

const TEARDOWN_EXPRESSION = '(() => { const removed = typeof window.__orcaPrismTeardown === "function";'
  + 'window.__orcaPrismTeardown?.();'
  + 'for (const key of ["BundleHash","CssText","HostAliases","InitialConfig","InitialTelemetry","LocalTelemetry"])'
  + ' delete window["__orcaPrism" + key]; return removed; })()';

export async function teardownAllPages() {
  const port = readOrcaCdpPort();
  if (!port) return 0;
  let pages;
  try { pages = await listOrcaPages(port); } catch { return 0; }

  let count = 0;
  for (const page of pages) {
    let client;
    try {
      client = await connectCdp(page.webSocketDebuggerUrl);
      if (await evaluate(client, TEARDOWN_EXPRESSION)) count += 1;
    } catch {
      // 窗口可能在拆除过程中关闭，继续处理其余窗口。
    } finally {
      client?.close();
    }
  }
  return count;
}

export async function syncOnce({ keepSession = true, service = quotaService } = {}) {
  const port = readOrcaCdpPort();
  const result = { port, injected: 0, skipped: 0 };
  if (!port) return result;
  let pages;
  try { pages = await listOrcaPages(port); } catch { return result; }
  if (!pages.length) return result;

  const bundle = readBundle(ROOT_DIR);
  let telemetry;
  let localSessions;
  const getLocalSessions = () => (localSessions ??= localSessionKvScanner.scanLocalSessions());
  const getTelemetry = async () => attachSessionCatalog(await (telemetry ??= service.getSnapshot()), getLocalSessions());
  for (const page of pages) {
    let session = keepSession ? attachedSessions.get(page.id) : null;
    try {
      if (session && session.wsUrl !== page.webSocketDebuggerUrl) {
        session.client.close();
        session = null;
      }
      session ??= await attach(page, keepSession);
      const { client } = session;
      const pageHash = keepSession && await evaluate(client, 'window.__orcaPrismBundleHash');

      if (pageHash !== bundle.hash) {
        if (keepSession) await wallpaperEngineService.stop();
        const payload = await getTelemetry();
        await evaluate(client, buildInjectionBundle({ bundle, telemetry: payload }));
        session.telemetryPushed = true;
        session.pushedWallpaperKey = '';
        await deliverWallpaperAssetToSession(session);
        if (keepSession) wallpaperEngineService.attach(getEngineEntry(session));
        session.lastLocalKvAt = Date.now();
        session.lastLocalKvDigest = computeLocalKvDigest(payload?.sessionCatalog?.local);
        result.injected += 1;
        log('[ok] 已向 Orca 窗口注入 Prism');
      } else {
        if (!session.telemetryPushed) {
          // 守护进程重启/升级后，即使页面 bundleHash 一致也补推一次启动只读快照与壁纸封面/缩略图
          const payload = await getTelemetry();
          const nextJson = JSON.stringify(payload);
          const curCfg = readConfig();
          const thumbsJson = JSON.stringify(readWallpaperPreviews(curCfg.wallpaper));
          const posterJson = JSON.stringify(readSpectrumPreviewDataUrl(ROOT_DIR));
          await evaluate(
            client,
            'window.__orcaPrismLocalTelemetry = ' + nextJson + ';'
            + 'window.__orcaPrismSpectrumPoster = ' + posterJson + ';'
            + 'window.__orcaPrismUpdateWallpaperThumbs?.(' + thumbsJson + ');'
            + 'window.__orcaPrismPushTelemetry?.(window.__orcaPrismLocalTelemetry);'
          );
          session.telemetryPushed = true;
          await deliverWallpaperAssetToSession(session, curCfg);
          if (keepSession) wallpaperEngineService.attach(getEngineEntry(session));
          session.lastLocalKvAt = Date.now();
          session.lastLocalKvDigest = computeLocalKvDigest(payload?.sessionCatalog?.local);
        }
        const now = Date.now();
        if (now - (session.lastLocalKvAt || 0) >= LOCAL_KV_INTERVAL) {
          // 仅做本机日志 stat 增量检查，绝不周期性自动拉取远端额度 API
          session.lastLocalKvAt = now;
          const local = getLocalSessions();
          const digest = computeLocalKvDigest(local);
          if (digest !== session.lastLocalKvDigest) {
            session.lastLocalKvDigest = digest;
            const localJson = JSON.stringify(local);
            await evaluate(client, '(() => {'
              + 'const t = window.__orcaPrismLocalTelemetry;'
              + 'if (!t || typeof t !== "object") return;'
              + 'const prevCat = t.sessionCatalog || {};'
              + 't.sessionCatalog = { ...prevCat, local: ' + localJson + ', localUpdatedAt: Date.now(), updatedAt: Date.now() };'
              + 'window.__orcaPrismPushTelemetry?.(t);'
              + '})();');
          }
        }
        result.skipped += 1;
      }
    } catch (err) {
      session?.client.close();
      if (attachedSessions.get(page.id) === session) attachedSessions.delete(page.id);
      log('[warn] Prism 窗口同步失败: ' + err.message);
    } finally {
      if (!keepSession) session?.client.close();
    }
  }
  return result;
}

export function readDaemonInfo(pidPath = PID_PATH) {
  try {
    const info = JSON.parse(fs.readFileSync(pidPath, 'utf8'));
    return Number.isSafeInteger(info?.pid) && info.pid > 0 ? info : null;
  } catch {
    return null;
  }
}

export function readDaemonPid(pidPath = PID_PATH) {
  return readDaemonInfo(pidPath)?.pid ?? null;
}

export function isProcessAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === 'EPERM';
  }
}

/**
 * 核验指定 PID 确实是当前仓库的 Prism 守护进程（防止系统重启后旧 PID 被其他进程复用导致误判）
 */
export function isPrismDaemonProcess(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
  if (pid === process.pid) return true;
  try {
    if (process.platform === 'linux') {
      const [exe, script, ...args] = fs.readFileSync('/proc/' + pid + '/cmdline', 'utf8').split('\0');
      return path.basename(exe) === 'node' && script === DAEMON_SCRIPT && !args.includes('--once');
    }

    if (process.platform === 'win32') {
      const ps = [
        POWERSHELL_UTF8,
        "$ErrorActionPreference = 'Stop'",
        '$p = Get-CimInstance Win32_Process -Filter ("ProcessId=" + $env:ORCA_PRISM_CHECK_PID)',
        '$script = [Regex]::Escape($env:ORCA_PRISM_DAEMON_SCRIPT)',
        '$q = [char]34',
        '$pattern = "^(?:" + $q + "[^" + $q + "]+" + $q + "|\\S+)\\s+(?:" + $q + $script + $q + "|" + $script + ")(?:\\s|$)"',
        '$isDaemon = $p.Name -eq "node.exe" -and $p.CommandLine -match $pattern',
        'if ($isDaemon -and $p.CommandLine -notmatch "\\s--once(\\s|$)") { "yes" }',
      ].join('; ');
      return execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], {
        encoding: 'utf8', windowsHide: true,
        env: { ...process.env, ORCA_PRISM_CHECK_PID: String(pid), ORCA_PRISM_DAEMON_SCRIPT: DAEMON_SCRIPT },
      }).trim() === 'yes';
    }

    const command = execFileSync('ps', ['-p', String(pid), '-o', 'comm=', '-o', 'args='], { encoding: 'utf8' });
    return /^(?:.*\/)?node\s/.test(command.trim()) && command.trimEnd().endsWith(' ' + DAEMON_SCRIPT);
  } catch {
    return false;
  }
}

export function acquirePidLock(pidPath = PID_PATH, {
  isAlive = isProcessAlive,
  isDaemon = isPrismDaemonProcess,
} = {}) {
  const write = () => fs.writeFileSync(pidPath, JSON.stringify({
    pid: process.pid, startedAt: new Date().toISOString(), version: DAEMON_VERSION,
  }) + '\n', { encoding: 'utf8', flag: 'wx' });

  try {
    write();
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
    const pid = readDaemonPid(pidPath);
    if (pid && pid !== process.pid && isAlive(pid) && isDaemon(pid)) return false;
    fs.rmSync(pidPath, { force: true });
    write();
  }
  return true;
}

async function main() {
  if (process.argv.includes('--teardown')) {
    log('已从 ' + await teardownAllPages() + ' 个 Orca 窗口移除 Prism');
    return;
  }

  if (process.argv.includes('--once')) {
    const result = await syncOnce({ keepSession: false });
    log('单次注入完成：port=' + result.port + ', injected=' + result.injected);
    if (!result.injected) process.exitCode = 2;
    return;
  }

  if (!acquirePidLock()) {
    log('检测到已有 Prism 守护进程，跳过重复启动');
    return;
  }
  log('Prism 守护进程已启动 (pid=' + process.pid + ')');

  let timer;
  let stopped = false;
  const cleanup = () => {
    stopped = true;
    clearTimeout(timer);
    wallpaperEngineService.stop().catch(() => {});
    for (const session of attachedSessions.values()) session.client.close();
    attachedSessions.clear();
    if (readDaemonPid() === process.pid) fs.rmSync(PID_PATH, { force: true });
    process.exit(0);
  };
  process.once('SIGINT', cleanup);
  process.once('SIGTERM', cleanup);
  process.on('unhandledRejection', (reason) => {
    log('[warn] Prism 守护捕获未处理异步异常: ' + summarizeCdpError(String(reason?.message || reason || 'unknown')));
  });
  process.on('uncaughtException', (err) => {
    log('[warn] Prism 守护捕获未处理异常: ' + summarizeCdpError(String(err?.message || err || 'unknown')));
  });

  const tick = async () => {
    try {
      await syncOnce();
    } catch (err) {
      log('[warn] Prism 守护同步失败: ' + err.message);
    }
    if (!stopped) timer = setTimeout(tick, 3000);
  };
  await tick();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    log('[error] ' + err.message);
    process.exitCode = 1;
  });
}
