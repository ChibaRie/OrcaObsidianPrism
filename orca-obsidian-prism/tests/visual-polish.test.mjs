import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import '../src/liquid-glass.js';

const glass = globalThis.__orcaPrismLiquidGlass;

test('字体名称净化：剔除控制字符、分号与引号，空值回退 default', () => {
  assert.equal(glass.sanitizeFontValue('JetBrains Mono'), 'JetBrains Mono');
  assert.equal(glass.sanitizeFontValue('  "Inter"; <script>  '), 'Inter script');
  assert.equal(glass.sanitizeFontValue(''), 'default');
  assert.equal(glass.sanitizeFontValue(null), 'default');
});

test('样式契约：沉浸式标题栏、液态玻璃、气泡材质、自定义字体与轻量模式规则完整', () => {
  const css = fs.readFileSync(new URL('../src/orca-prism.css', import.meta.url), 'utf8');
  assert.match(css, /data-orca-prism-title-style="clear"/);
  assert.match(css, /data-orca-prism-title-style="mist"/);
  assert.match(css, /data-orca-prism-title-style="veil"/);
  assert.match(css, /\[data-tab-group-strip-id\]\[data-shell-top-strip\]/);
  assert.match(css, /data-orca-prism-liquid-glass="1"/);

  const runtime = fs.readFileSync(new URL('../src/orca-runtime.js', import.meta.url), 'utf8');
  assert.match(runtime, /hasNativeTitleBarOverlay/);
  assert.match(runtime, /syncWindowChrome/);
  assert.match(runtime, /#00000001/);
  assert.match(css, /url\("#orca-prism-lens"\)/);
  assert.match(css, /data-orca-prism-bubble="prism"/);
  assert.match(css, /data-orca-prism-bubble="aura"/);
  assert.match(css, /data-orca-prism-ui-font="1"/);
  assert.match(css, /data-orca-prism-code-font="1"/);
  assert.match(css, /data-orca-prism-ligatures="0"/);
  assert.match(css, /data-orca-prism-perf="1"/);
  assert.match(css, /data-orca-prism-reduce-host-motion="1"/);
  assert.match(css, /data-orca-prism-docked="1"/);

  const manifest = JSON.parse(fs.readFileSync(new URL('../src/bundle-manifest.json', import.meta.url), 'utf8'));
  const idxGlass = manifest.scripts.indexOf('src/liquid-glass.js');
  const idxRuntime = manifest.scripts.indexOf('src/orca-runtime.js');
  assert.ok(idxGlass >= 0 && idxRuntime > idxGlass, 'liquid-glass.js 须先于 orca-runtime.js 注入');
});
