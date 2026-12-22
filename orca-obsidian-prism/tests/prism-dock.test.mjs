import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import '../src/prism-dock.js';

const dockApi = globalThis.__orcaPrismDock;

test('Prism Dock 模块导出与构建清单顺序契约', () => {
  assert.equal(dockApi.HOST_ID, 'orca-prism-dock-host');
  assert.equal(typeof dockApi.mountPrismDock, 'function');
  assert.match(dockApi.DOCK_STYLE_CSS, /\.prism-dock/);
  assert.match(dockApi.DOCK_STYLE_CSS, /\.dock-rail/);
  assert.match(dockApi.DOCK_STYLE_CSS, /\.theme-grid/);
  assert.match(dockApi.DOCK_STYLE_CSS, /\.scene-grid/);
  assert.doesNotMatch(dockApi.DOCK_STYLE_CSS, /\.op-heat-grid/);

  const manifest = JSON.parse(fs.readFileSync(new URL('../src/bundle-manifest.json', import.meta.url), 'utf8'));
  const idxDock = manifest.scripts.indexOf('src/prism-dock.js');
  const idxRuntime = manifest.scripts.indexOf('src/orca-runtime.js');
  assert.ok(idxDock >= 0 && idxRuntime > idxDock, 'prism-dock.js 须位于 orca-runtime.js 之前');
  assert.equal(manifest.scripts.includes('src/usage-heatmap.js'), false, '已移除 usage-heatmap.js');

  const runtimeSrc = fs.readFileSync(new URL('../src/orca-runtime.js', import.meta.url), 'utf8');
  assert.doesNotMatch(runtimeSrc, /Math\.min\(r\.width - 16,\s*740\)/, '宠物舞台宽度不应被 740px 硬截断');
  assert.match(runtimeSrc, /rawRight - rawLeft/, '宠物舞台应覆盖输入框全宽以允许宠物移动到最右侧');
});
