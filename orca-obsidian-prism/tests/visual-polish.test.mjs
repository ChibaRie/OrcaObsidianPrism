import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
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

test('Orca 插件清单资产契约：根目录与主题目录清单的全部图标、截图、主题及 background.path 均有效', () => {
  const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
  const manifests = [
    path.join(repoRoot, 'orca-plugin.json'),
    path.join(repoRoot, 'obsidian-prism-themes', 'orca-plugin.json'),
  ];
  const versions = new Set();
  for (const manifestPath of manifests) {
    assert.ok(fs.existsSync(manifestPath), `缺少插件清单: ${manifestPath}`);
    const baseDir = path.dirname(manifestPath);
    const data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    versions.add(data.version);
    assert.ok(!/^orca\b/i.test(data.name || ''), `插件显示名不可以 Orca 开头: ${data.name}`);
    assert.ok(!/official\s+orca/i.test(data.name || ''), `插件显示名不可含 Official Orca: ${data.name}`);
    assert.ok(!/^(orca|official|anthropic|openai|github|stablyai)/i.test(data.id || ''), `插件 id 不可使用保留前缀: ${data.id}`);
    assert.ok(!/^(orca|official|anthropic|openai|github|stablyai)/i.test(data.publisher || ''), `publisher 不可使用保留前缀: ${data.publisher}`);
    if (data.icon) assert.ok(fs.existsSync(path.join(baseDir, data.icon)), `缺少 icon: ${data.icon}`);
    if (data.cover?.path) {
      assert.ok(fs.existsSync(path.join(baseDir, data.cover.path)), `缺少 cover: ${data.cover.path}`);
      assert.ok((data.cover.alt || '').length <= 160, 'cover.alt 长度不可超过 160');
    }
    for (const shot of data.screenshots || []) {
      assert.ok(fs.existsSync(path.join(baseDir, shot.path)), `缺少 screenshot: ${shot.path}`);
      assert.ok((shot.alt || '').length <= 160, `screenshot.alt 超过 160 字符: ${shot.path}`);
    }
    for (const theme of data.contributes?.themes || []) {
      const themePath = path.join(baseDir, theme.path);
      assert.ok(fs.existsSync(themePath), `缺少 theme: ${theme.path}`);
      const themeJson = JSON.parse(fs.readFileSync(themePath, 'utf8'));
      if (themeJson.background?.path) {
        assert.ok(
          fs.existsSync(path.join(baseDir, themeJson.background.path)),
          `${manifestPath} -> ${theme.path} 的 background.path 未找到: ${themeJson.background.path}`,
        );
      }
    }
    for (const term of data.contributes?.terminalThemes || []) {
      assert.ok(fs.existsSync(path.join(baseDir, term.path)), `缺少 terminalTheme: ${term.path}`);
    }
  }
  assert.equal(versions.size, 1, '根目录与子目录 orca-plugin.json 版本号必须保持一致');
});
