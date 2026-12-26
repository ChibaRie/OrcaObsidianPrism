// SPDX-License-Identifier: GPL-3.0-only
// Orca Obsidian Prism — Shadow DOM Prism Dock 侧栏控制台
// Adapted from RMvdesi/obsidian-prism & XiGuaOhh/codex-prism (GPL-3.0-only).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.__orcaPrismDock = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const HOST_ID = 'orca-prism-dock-host';
  const SPECTRUM_FILE = '@spectrum';

  const SVG_PATHS = {
    themes: 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM9 4v16m0-10h12',
    workspace: 'M7 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H7Zm0 5 3 3-3 3m6 0h4',
    appearance: 'M12 3a9 9 0 1 0 0 18c1.7 0 2.1-1.4 1.3-2.6-1.1-1.7.1-3.5 2.2-3.5H18a3 3 0 0 0 3-3C21 7 17 3 12 3ZM7.4 11h.1m2.4-3.8h.1m4.2.1h.1m2.8 3.2h.1',
    wallpaper: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 16l5-5 5 5 3-3 5 5M14.5 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0Z',
    motion: 'M2 13h4l3.5-9 5 16 3.5-10 2 3h2',
    mascot: 'M4 13V4l5 3h6l5-3v9c0 4-3 7-8 7s-8-3-8-7Zm5-1v1m6-1v1m-4 3h2',
    system: 'm9 4 1-2h4l1 2 2 1 2.4-.1 2 3.6L20 11v2l1.4 2.5-2 3.6L17 19l-2 1-1 2h-4l-1-2-2-1-2.4.1-2-3.6L4 13v-2L2.6 8.5l2-3.6L7 5l2-1Zm-.5 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0Z',
    close: 'M6 6l12 12m0-12L6 18',
    pin: 'M8 3h8l-1 7 3 3v2H6v-2l3-3-1-7Zm4 12v6',
    check: 'm5 12 4.2 4.2L19 6.5',
    heart: 'M20 5c-2.5-2.5-6.2-1.6-8 1-1.8-2.6-5.5-3.5-8-1-5.4 5.4 1 10 8 16 7-6 13.4-10.6 8-16Z',
    upload: 'M5 15v4q0 1 1 1h12q1 0 1-1v-4M12 16V4m-5 5 5-5 5 5',
    play: 'M7 4v16l13-8Z',
    moon: 'M20 14A8 8 0 0 1 10 4a8.5 8.5 0 1 0 10 10Z',
    sun: 'M8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M19 5l-1.4 1.4M6.4 17.6 5 19',
    reload: 'M4 11a8 8 0 1 1 2 7M4 4v7h7',
    keyboard: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Zm3 4h.1m3 0h.1m3 0h.1m3 0h.1M7 12h.1m3 0h.1m3 0h.1m3 0h.1M9 15h6',
  };

  const DOCK_STYLE_CSS = `
:host {
  display: block;
  position: fixed;
  inset: 0;
  z-index: 9994;
  pointer-events: none;
  color-scheme: dark;
  font-family: var(--font-sans);
  font-size: 13px;
  line-height: 1.5;
  color: var(--ink-primary);
  user-select: none;
  -webkit-font-smoothing: antialiased;
  --font-sans: "Segoe UI Variable", "Segoe UI", "PingFang SC", "Microsoft YaHei UI", system-ui, sans-serif;
  --font-mono: "Cascadia Code", "JetBrains Mono", Consolas, ui-monospace, monospace;
  --rail-width: 54px;
  --dock-width: clamp(380px, var(--op-dock-user-width, 424px), 560px);
  --dock-titlebar-inset: 36px;
  --rail-bg: oklch(0.122 0.005 260);
  --dock-bg: oklch(0.162 0.006 260 / 0.92);
  --dock-solid: oklch(0.162 0.006 260);
  --group-bg: oklch(0.222 0.007 260 / 0.88);
  --group-hover: oklch(0.248 0.008 260 / 0.92);
  --recessed: oklch(0.132 0.005 260);
  --ink-primary: oklch(0.945 0.004 255);
  --ink-secondary: oklch(0.845 0.006 255);
  --ink-muted: oklch(0.765 0.006 255);
  --ink-quiet: color-mix(in oklab, var(--ink-muted) 84%, var(--dock-solid));
  --ink-on-accent: oklch(0.145 0.012 240);
  --seg-active-bg: oklch(0.305 0.009 260);
  --seg-active-ink: oklch(0.962 0.004 255);
  --seg-active-shadow: inset 0 1px 0 oklch(0.95 0.02 225 / 0.14), 0 1px 3px oklch(0.05 0.01 260 / 0.36);
  --accent: oklch(0.76 0.09 225);
  --accent-soft: oklch(0.76 0.09 225 / 0.16);
  --accent-edge: oklch(0.78 0.10 225 / 0.72);
  --prism-blade: var(--accent);
  --prism-top-sheen: linear-gradient(90deg, transparent 2%, #80cfff 29%, #c5a9fd 52%, #efb698 72%, transparent 98%);
  --hairline: oklch(0.92 0.004 260 / 0.08);
  --hairline-strong: oklch(0.92 0.004 260 / 0.14);
  --dock-shadow: 0 24px 64px oklch(0.05 0.01 260 / 0.58), -1px 0 0 oklch(0.90 0.02 225 / 0.08);
  --dock-blur: blur(22px) saturate(1.22);
  --radius-group: 14px;
  --ease-dock: cubic-bezier(0.22, 1, 0.36, 1);
  --sheen-opacity: 0.62;
}
:host([data-theme="light"]) {
  color-scheme: light;
  --rail-bg: oklch(0.934 0.007 248);
  --dock-bg: oklch(0.962 0.005 248 / 0.94);
  --dock-solid: oklch(0.962 0.005 248);
  --group-bg: oklch(0.996 0.002 250 / 0.96);
  --group-hover: oklch(0.984 0.004 248 / 0.98);
  --recessed: oklch(0.938 0.006 248);
  --ink-primary: oklch(0.190 0.010 255);
  --ink-secondary: oklch(0.335 0.010 255);
  --ink-muted: oklch(0.450 0.012 255);
  --ink-on-accent: oklch(0.990 0.002 250);
  --seg-active-bg: oklch(0.999 0.001 250);
  --seg-active-ink: oklch(0.190 0.010 255);
  --seg-active-shadow: 0 1px 2px oklch(0.22 0.015 250 / 0.10), 0 0 0 1px oklch(0.22 0.012 250 / 0.07);
  --accent: oklch(0.46 0.15 256);
  --accent-soft: oklch(0.48 0.14 256 / 0.12);
  --accent-edge: oklch(0.48 0.15 256 / 0.82);
  --hairline: oklch(0.22 0.010 255 / 0.085);
  --hairline-strong: oklch(0.22 0.010 255 / 0.15);
  --dock-shadow: 0 20px 54px oklch(0.25 0.015 250 / 0.16), -1px 0 0 oklch(0.28 0.012 250 / 0.10);
}
:host([data-theme="dark"][data-palette="warm"]) {
  --rail-bg: oklch(0.122 0.008 70);
  --dock-bg: oklch(0.164 0.008 70 / 0.92);
  --dock-solid: oklch(0.164 0.008 70);
  --group-bg: oklch(0.224 0.009 70 / 0.90);
  --recessed: oklch(0.132 0.007 70);
}
:host([data-theme="dark"][data-palette="warm"][data-accent="follow"]) {
  --accent: oklch(0.79 0.09 72);
  --accent-soft: oklch(0.79 0.09 72 / 0.16);
  --accent-edge: oklch(0.81 0.10 72 / 0.72);
}
:host([data-theme="light"][data-light-paper="alabaster"]) {
  --rail-bg: oklch(0.928 0.012 80);
  --dock-bg: oklch(0.958 0.009 80 / 0.94);
  --dock-solid: oklch(0.958 0.009 80);
  --group-bg: oklch(0.994 0.005 80 / 0.96);
  --recessed: oklch(0.934 0.011 80);
}
:host([data-theme="light"][data-light-paper="alabaster"][data-accent="follow"]) {
  --accent: oklch(0.47 0.13 42);
  --accent-soft: oklch(0.47 0.13 42 / 0.12);
  --accent-edge: oklch(0.47 0.14 42 / 0.80);
}
:host([data-accent="cobalt"]) { --accent: oklch(0.74 0.13 255); --accent-soft: oklch(0.74 0.13 255 / 0.16); --accent-edge: oklch(0.76 0.14 255 / 0.72); }
:host([data-theme="light"][data-accent="cobalt"]) { --accent: oklch(0.45 0.14 255); --accent-soft: oklch(0.45 0.14 255 / 0.13); --accent-edge: oklch(0.45 0.15 255 / 0.82); }
:host([data-accent="iris"]) { --accent: oklch(0.73 0.14 292); --accent-soft: oklch(0.73 0.14 292 / 0.16); --accent-edge: oklch(0.75 0.15 292 / 0.72); }
:host([data-theme="light"][data-accent="iris"]) { --accent: oklch(0.45 0.15 292); --accent-soft: oklch(0.45 0.15 292 / 0.13); --accent-edge: oklch(0.45 0.16 292 / 0.82); }
:host([data-accent="amber"]), :host([data-accent="warm"]) { --accent: oklch(0.80 0.12 80); --accent-soft: oklch(0.80 0.12 80 / 0.16); --accent-edge: oklch(0.82 0.13 80 / 0.72); }
:host([data-theme="light"][data-accent="amber"]), :host([data-theme="light"][data-accent="warm"]) { --accent: oklch(0.46 0.12 72); --accent-soft: oklch(0.46 0.12 72 / 0.13); --accent-edge: oklch(0.46 0.13 72 / 0.82); }
:host([data-accent="mono"]) { --accent: oklch(0.84 0.01 255); --accent-soft: oklch(0.84 0.01 255 / 0.14); --accent-edge: oklch(0.86 0.01 255 / 0.65); }
:host([data-theme="light"][data-accent="mono"]) { --accent: oklch(0.32 0.01 255); --accent-soft: oklch(0.32 0.01 255 / 0.11); --accent-edge: oklch(0.32 0.01 255 / 0.72); }
:host([data-tinted="1"]) {
  --accent: var(--op-wp-tone-1);
  --accent-soft: color-mix(in srgb, var(--accent) 16%, transparent);
  --accent-edge: color-mix(in srgb, var(--accent) 82%, transparent);
  --prism-top-sheen: linear-gradient(90deg, transparent, var(--accent), var(--op-wp-tone-2), transparent);
}
[hidden] { display: none !important; }
div, section, header, nav, main, button, input, select, label, p, h2, h3, span, kbd, code { box-sizing: border-box; }
button, input, select { font-family: inherit; font-size: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: transparent; padding: 0; -webkit-app-region: no-drag; }
button:disabled { opacity: 0.42; cursor: default; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.prism-dock:focus { outline: none; }
button:not(:disabled):active { scale: 0.975; }
button, .switch span { transition: color 150ms, background-color 150ms, box-shadow 150ms, scale 180ms var(--ease-dock); }
svg { flex: none; }

.prism-dock {
  position: fixed;
  top: var(--dock-titlebar-inset, 36px);
  right: 0;
  bottom: 0;
  width: min(var(--dock-width), 92vw);
  height: calc(100vh - var(--dock-titlebar-inset, 36px));
  border-top-left-radius: 12px;
  border-left: 1px solid var(--hairline);
  display: grid;
  grid-template: "head rail" auto "main rail" minmax(0, 1fr) "notice rail" auto / minmax(0, 1fr) var(--rail-width);
  background: var(--dock-bg);
  backdrop-filter: var(--dock-blur);
  -webkit-backdrop-filter: var(--dock-blur);
  box-shadow: var(--dock-shadow);
  overflow: hidden;
  pointer-events: auto;
  isolation: isolate;
  transform: translate3d(0, 0, 0);
  opacity: 1;
  transition: transform 220ms var(--ease-dock), opacity 180ms ease, width 200ms var(--ease-dock);
}
.prism-dock::before {
  content: "";
  position: absolute;
  top: 0; left: 0; right: var(--rail-width); height: 1px;
  background: var(--prism-top-sheen);
  opacity: var(--sheen-opacity);
  pointer-events: none;
  z-index: 4;
}
:host([data-dock-open="0"]) .prism-dock {
  transform: translateX(102%);
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  transition: transform 210ms var(--ease-dock), opacity 160ms ease, visibility 0s 210ms;
}
.prism-dock.is-resizing { transition: none !important; }
.prism-dock[data-active-tab="wallpaper"] {
  --dock-bg: oklch(0.146 0.006 260 / 0.94);
  --group-bg: oklch(0.204 0.007 260 / 0.88);
  --recessed: oklch(0.118 0.005 260);
}
:host([data-theme="light"]) .prism-dock[data-active-tab="wallpaper"] {
  --dock-bg: oklch(0.952 0.006 248 / 0.95);
  --group-bg: oklch(0.992 0.003 250 / 0.96);
  --recessed: oklch(0.928 0.007 248);
}
.dock-resize-handle {
  position: absolute; top: 0; bottom: 0; left: 0; width: 6px; z-index: 12; cursor: ew-resize; touch-action: none;
}
.dock-resize-handle::after {
  content: ""; position: absolute; top: 12px; bottom: 12px; left: 1px; width: 2px; border-radius: 2px;
  background: var(--accent); opacity: 0; transition: opacity 140ms ease;
}
.dock-resize-handle:hover::after, .prism-dock.is-resizing .dock-resize-handle::after { opacity: 0.9; }

.dock-head {
  grid-area: head;
  padding: 10px 14px 10px 18px;
  background: linear-gradient(108deg, var(--accent-soft), transparent 56%);
  border-bottom: 1px solid var(--hairline);
}
.dock-head-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dock-title { margin: 0; display: flex; align-items: center; gap: 9px; font-size: 15px; font-weight: 650; letter-spacing: -0.015em; white-space: nowrap; }
.dock-title small { color: var(--ink-muted); font-size: 12px; border-left: 1px solid var(--hairline-strong); margin-left: 2px; padding-left: 10px; font-weight: 450; }
.dock-head-actions { display: flex; align-items: center; gap: 9px; }

.prism-logo { display: inline-block; position: relative; aspect-ratio: 1; width: 22px; flex: none; filter: drop-shadow(0 0 5px #7fbaff32); }
.prism-logo i { position: absolute; inset: 0; }
.prism-logo i:nth-child(1) { clip-path: polygon(50% 4%, 50% 64%, 0 88%); background: linear-gradient(118deg, #d0ecff 23%, #78c4fb 54%, #3979cd 80%); }
.prism-logo i:nth-child(2) { clip-path: polygon(50% 4%, 50% 64%, 100% 88%); background: linear-gradient(35deg, #8b75d7 33%, #ddd6ff 69%, #fff); }
.prism-logo i:nth-child(3) { clip-path: polygon(50% 65%, 100% 88%, 0 88%); background: linear-gradient(90deg, #5cc7ed, #a39eef 47%, #efb3a9 83%, #ffd992); }

.icon-button { display: grid; place-items: center; width: 25px; height: 25px; color: var(--ink-muted); border-radius: 7px; }
.icon-button:hover, .icon-button[aria-pressed="true"] { color: var(--accent); background: var(--accent-soft); }
.icon-button[aria-pressed="true"] svg { fill: var(--accent-soft); }

.dock-rail {
  grid-area: rail; display: flex; flex-direction: column; align-items: center; justify-content: space-between;
  padding: 12px 0; background: var(--rail-bg); border-left: 1px solid var(--hairline); gap: 16px; overflow: auto; scrollbar-width: none;
}
.rail-top-group, .rail-bottom-group { display: flex; flex-direction: column; align-items: center; gap: 9px; width: 100%; }
.rail-btn {
  position: relative; width: 42px; height: 52px; border-radius: 10px;
  display: inline-flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px;
  color: var(--ink-quiet);
}
.rail-btn span { font-size: 10.5px; line-height: 1.1; }
.rail-btn:hover { background: var(--group-bg); color: var(--ink-primary); }
.rail-btn.is-active { background: var(--accent-soft); color: var(--accent); }
.rail-btn.is-active::after {
  content: ""; width: 2px; height: 26px; border-radius: 8px; position: absolute; left: -6px; top: 13px;
  background: var(--prism-blade); box-shadow: 0 0 9px var(--accent-edge);
}

.dock-main {
  grid-area: main; min-height: 0; overflow-y: auto; overflow-x: hidden;
  padding: 15px 17px 24px; display: flex; flex-direction: column; gap: 14px;
  container-type: inline-size; container-name: dock-main;
  overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--hairline-strong) transparent;
}
.dock-main > * { flex: none; }
.themes { display: flex; flex-direction: column; gap: 11px; }
.dock-group {
  background: var(--group-bg); border-radius: var(--radius-group); padding: 14px;
  border: 1px solid var(--hairline); display: flex; flex-direction: column; gap: 13px;
}
.section-head, .setting, .mini-switch, .wrap, .chip, .upload, .model-name, .tint-label, .tint-strip { display: flex; align-items: center; gap: 8px; }
.section-head, .setting { justify-content: space-between; min-height: 22px; }
.section-head h3 { font-size: 13px; font-weight: 600; margin: 0; }
.setting-label, .range-row { font-size: 12.5px; color: var(--ink-secondary); }
.mini-switch { color: var(--ink-muted); font-size: 11.5px; }
.hint { margin: 0; font-size: 11.8px; line-height: 1.55; color: var(--ink-muted); }

.theme-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.theme-card {
  position: relative; padding: 3px; overflow: hidden; text-align: left; border-radius: 12px;
  background: var(--group-bg); box-shadow: inset 0 0 0 1px var(--hairline-strong);
}
.theme-card:hover, .chip:not(:disabled):hover { background: var(--group-hover); box-shadow: inset 0 0 0 1px var(--accent-edge); }
.theme-card[aria-pressed="true"] {
  box-shadow: inset 0 0 0 1.5px var(--accent-edge), 0 2px 12px -6px var(--accent-soft);
  background: var(--accent-soft); color: var(--accent);
}
.model-name { font-size: 12px; font-weight: 500; padding: 6px 7px 4px; gap: 6px; }
.model-name > svg { opacity: 0.82; }
.theme-caption { display: block; margin: 0 7px 6px; font-size: 11.5px; color: var(--ink-muted); line-height: 1.4; }
.theme-card { display: flex; flex-direction: column; align-items: stretch; }
.theme-card .model { flex: none; }
.theme-card .model-name { flex-wrap: wrap; }
.checked { display: grid; place-items: center; width: 16px; height: 16px; border-radius: 50%; background: var(--accent); color: var(--ink-on-accent); margin-left: auto; }
.checked svg { stroke-width: 2.6; }
.model {
  --base: #10121b; --side: #080910; --surface: #242632; --stroke: #dce2fa; --line: #ffffff1c;
  --beam: #3999eb; --reflex: #966cf6;
  position: relative; height: clamp(56px, 18cqw, 82px); display: grid; grid-template-columns: 24% 1fr;
  background: var(--base); overflow: hidden; border-radius: 9px;
}
[data-theme-key="warm-dark"] .model { --base: #211b18; --side: #110f0e; --surface: #322b27; --stroke: #f3dac2; --beam: #d68942; --reflex: #e85a51; }
[data-theme-key="titanium-dark"] .model { --base: #0f1526; --side: #090d18; --surface: #1d2640; --stroke: #d4e0ff; --beam: #5c98f8; --reflex: #61d5f4; }
[data-theme-key="crystal-light"] .model { --base: #f5f9ff; --side: #dfe8f7; --surface: #fafcff; --stroke: #5c799d; --line: #8f9eb633; --beam: #66d2ed; --reflex: #9d8beb; }
[data-theme-key="alabaster-light"] .model { --base: #fffaf3; --side: #ede3d6; --surface: #fffcf8; --stroke: #957960; --line: #79583726; --beam: #f5bc71; --reflex: #e8917a; }
[data-theme-key="nebula-light"] .model { --base: #f4f6fd; --side: #e4e9f8; --surface: #ffffff; --stroke: #4c5d87; --line: #6b7ea830; --beam: #6b8ef7; --reflex: #a887f8; }
.model-side { display: flex; flex-direction: column; padding: 8px 5px; gap: 5px; background: var(--side); border-right: 1px solid var(--line); }
.model-side i, .model-chat i { display: block; width: 74%; height: 2px; border-radius: 3px; background: var(--stroke); opacity: 0.3; }
.model-side i:first-child { width: 38%; margin-bottom: 3px; }
.model-side i:nth-child(2) { background: var(--beam); opacity: 0.9; width: 95%; }
.model-chat {
  display: flex; flex-direction: column; padding: 10% 12% 5%; gap: 5px;
  background:
    radial-gradient(ellipse at 40% 94%, color-mix(in srgb, var(--beam) 63%, transparent), transparent 71%),
    radial-gradient(ellipse at 80% 84%, color-mix(in srgb, var(--reflex) 51%, transparent), transparent 54%);
}
.model-chat b { align-self: flex-end; height: 6px; width: 37%; background: color-mix(in srgb, var(--beam) 50%, var(--surface)); border-radius: 6px; }
.model-chat i { width: 51%; opacity: 0.47; }
.model-chat i + i { width: 73%; opacity: 0.25; }
.model-input { height: 26%; margin-top: auto; padding-right: 4px; background: var(--surface); border: 1px solid var(--line); border-radius: 5px; display: flex; align-items: center; justify-content: end; }
.model-input span { background: var(--stroke); width: 5px; height: 5px; border-radius: 50%; }

.switch { width: 32px; height: 19px; padding: 3px; border-radius: 16px; flex: none; background: var(--hairline-strong); box-shadow: inset 0 0 0 1px var(--hairline); }
.switch span { display: block; width: 13px; height: 13px; border-radius: 50%; background: var(--ink-secondary); box-shadow: 0 1px 3px #0003; transition: transform 200ms var(--ease-dock); }
.switch[aria-checked="true"] { background: var(--accent); }
.switch[aria-checked="true"] span { transform: translateX(13px); background: var(--ink-on-accent); }
.switch:hover { filter: brightness(1.08); }

.swatches { display: flex; gap: 9px; padding-right: 2px; }
.dot { background: linear-gradient(130deg, #80d4ea 16%, #a795ff 56%, #ffbe91); width: 19px; height: 19px; color: #151723; border-radius: 50%; display: grid; place-items: center; }
.dot[data-tone="cobalt"] { background: #78abfc; }
.dot[data-tone="iris"] { background: #b196fb; }
.dot[data-tone="amber"] { background: #f6bc6b; }
.dot[data-tone="mono"] { background: #d4d9e1; }
.dot[data-tone="warm"] { background: #df8b5c; }
.dot[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--group-bg), 0 0 0 3px var(--accent-edge); }
.dot:hover { scale: 1.12; }
.tint-strip { display: none; border-radius: 10px; overflow: hidden; gap: 0; }
:host([data-tinted="1"]) .tint-strip { display: flex; }
.tint-strip i { width: 10px; height: 12px; background: var(--op-wp-tone-0); }
.tint-strip i:nth-child(2) { background: var(--op-wp-tone-1); }
.tint-strip i:nth-child(3) { background: var(--op-wp-tone-2); }
.tint-strip i:nth-child(4) { background: var(--op-wp-tone-3); }

.segments { display: flex; min-width: 0; gap: 2px; border-radius: 10px; padding: 3px; background: var(--recessed); box-shadow: inset 0 0 0 1px var(--hairline); }
.segments.wide { width: 100%; }
.segment { flex: 1 1 auto; padding: 5px 10px; min-width: 38px; border-radius: 7px; color: var(--ink-muted); white-space: nowrap; font-size: 12px; text-align: center; }
.segment:hover { color: var(--ink-primary); background: var(--hairline); }
.segment[aria-pressed="true"] { background: var(--seg-active-bg); color: var(--seg-active-ink); box-shadow: var(--seg-active-shadow); font-weight: 550; }

.range-row { display: grid; grid-template-columns: 68px minmax(0, 1fr) 43px; gap: 9px; align-items: center; }
.metric, kbd, .source { color: var(--ink-muted); font: 11.5px/1.4 var(--font-mono); }
.metric { color: var(--accent); text-align: right; font-variant-numeric: tabular-nums; }
.slider { appearance: none; border: 0; margin: 0; width: 100%; height: 20px; cursor: pointer; background: transparent; }
.slider::-webkit-slider-runnable-track {
  height: 5px; border-radius: 5px;
  background: linear-gradient(to right, var(--accent-edge), var(--accent)) 0 50% / var(--amount, 0%) 100% no-repeat, var(--hairline-strong);
}
.slider::-webkit-slider-thumb {
  appearance: none; width: 12px; height: 12px; background: var(--ink-primary); border-radius: 50%;
  margin-top: -3.5px; box-shadow: 0 1px 4px #0005, 0 0 0 2px var(--group-bg);
}

.scene-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
.scene-tile { position: relative; }
.preview { width: 100%; display: grid; place-items: center; overflow: hidden; position: relative; aspect-ratio: 1.86; border-radius: 11px; background: var(--group-bg); }
.preview img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: scale 360ms var(--ease-dock); }
.preview:hover img { scale: 1.05; }
.preview[aria-pressed="true"] { outline: 2px solid var(--accent); outline-offset: 1px; }
.scene-name { position: absolute; inset: auto 0 0; text-align: start; line-height: 1.6; font-size: 11.5px; font-weight: 500; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; color: #fff; background: linear-gradient(transparent, #07121fb8); padding: 18px 8px 5px; }
.scene-tile .icon-button { position: absolute; right: 5px; top: 5px; width: 22px; height: 22px; border-radius: 50%; color: #fff; background: #10122668; backdrop-filter: blur(10px); }
.scene-tile .icon-button + .icon-button { right: 31px; visibility: hidden; }
.scene-tile:hover .icon-button, .scene-tile:focus-within .icon-button { visibility: visible; }
.scene-tile .icon-button svg { width: 13px; }
.scene-tile .icon-button[aria-pressed="true"] svg { color: #ff9cae; fill: currentColor; }
.scene-tile .checked { position: absolute; top: 7px; left: 7px; }
.featured-video { grid-column: 1 / -1; }
.featured-video .preview { aspect-ratio: 2.9; }
.featured-video .scene-name { font-size: 13px; font-weight: 600; padding: 30px 88px 8px 11px; background: linear-gradient(transparent, #06081cdb); }
.scene-video-label { position: absolute; right: 10px; bottom: 9px; display: flex; align-items: center; gap: 4px; color: #fff; font-size: 11px; }
.scene-video-label svg { fill: currentColor; }

.upload, .chip { justify-content: center; font-weight: 500; border-radius: 9px; font-size: 12px; background: var(--recessed); padding: 7px 10px; box-shadow: inset 0 0 0 1px var(--hairline-strong); }
.upload { width: 100%; background: var(--group-bg); padding: 10px; }
.upload:hover, .chip[aria-pressed="true"] { color: var(--accent); background: var(--accent-soft); }
.primary { background: var(--accent); color: var(--ink-on-accent); }
.wrap { flex-wrap: wrap; gap: 6px; }
.tricks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.font-sample { font-size: 16px; min-height: 32px; margin: 0; overflow-wrap: anywhere; }
.font-input { width: 100%; padding: 8px 10px; background: var(--recessed); border: 1px solid var(--hairline); border-radius: 9px; outline: none; }
.font-input:focus { border-color: var(--accent-edge); }

.notice {
  grid-area: notice; margin: 0 14px 14px; min-width: 0; overflow-wrap: anywhere;
  border: 1px solid var(--hairline-strong); border-radius: 12px; background: var(--dock-solid);
  box-shadow: var(--dock-shadow); padding: 11px 12px; display: flex; justify-content: space-between; align-items: center; gap: 9px;
}
.text-button { font-size: 12px; font-weight: 600; color: var(--accent); flex: none; }
.question { position: absolute; inset: 0; z-index: 25; background: #0006; display: grid; place-items: center; padding: 24px; }
.question .dock-group { background: var(--dock-solid); width: min(100%, 280px); box-shadow: var(--dock-shadow); }
.question .wrap { justify-content: end; }
@container dock-main (max-width: 300px) {
  .dock-group { padding: 10px; }
  .setting { flex-wrap: wrap; }
  .segment { padding-inline: 6px; }
  .theme-caption { margin-inline: 5px; }
}
@media (prefers-reduced-motion: reduce) {
  .prism-dock, :host([data-dock-open="0"]) .prism-dock, button, .preview img, .switch span { transition: none; }
}
`;

  function mountPrismDock({
    doc = document,
    win = window,
    getConfig,
    getEffectiveSurface,
    getWallpaperThumbs,
    getSpectrumPoster,
    getWallpaperRuntime,
    isWallpaperTinted,
    patchConfig,
    resetAppearance,
    sendHost,
    runAction,
    onOpenChange,
  }) {
    const existing = doc.getElementById(HOST_ID);
    if (existing) existing.remove();

    const host = doc.createElement('div');
    host.id = HOST_ID;
    host.setAttribute('data-orca-prism-ignore', '1');
    host.dataset.dockOpen = '0';
    const shadow = host.attachShadow({ mode: 'open' });

    const el = (tag, cls, ...children) => {
      const n = doc.createElement(tag);
      if (cls) n.className = cls;
      for (const c of children) if (c != null && c !== false) n.append(c);
      return n;
    };
    const icon = (name, size = 18) => {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = doc.createElementNS(ns, 'svg');
      svg.setAttribute('width', String(size));
      svg.setAttribute('height', String(size));
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '1.7');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      const p = doc.createElementNS(ns, 'path');
      p.setAttribute('d', SVG_PATHS[name] || '');
      svg.append(p);
      return svg;
    };
    const mark = () => el('span', 'prism-logo', el('i'), el('i'), el('i'));

    const isZh = () => {
      const lang = getConfig()?.language || 'auto';
      if (lang === 'en') return false;
      if (lang === 'zh-CN') return true;
      return !String(win.navigator?.language || 'zh').toLowerCase().startsWith('en');
    };
    const tr = (zh, en) => (isZh() ? zh : en);

    let open = false;
    let activeTab = 'appearance';
    let galleryFilter = 'all';
    let busy = false;
    let dragging = null;
    let lastWidth = 424;
    let toastTimer = 0;
    let confirmNode = null;
    let destroyed = false;

    const head = el('header', 'dock-head');
    const rail = el('nav', 'dock-rail');
    const main = el('main', 'dock-main');
    const handle = el('div', 'dock-resize-handle');
    handle.tabIndex = 0;
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-valuemin', '380');
    handle.setAttribute('aria-valuemax', '560');
    const notice = el('div', 'notice');
    notice.setAttribute('role', 'status');
    notice.hidden = true;
    const panel = el('section', 'prism-dock', handle, head, rail, main, notice);
    panel.id = 'prism-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Prism Dock');
    panel.tabIndex = -1;

    const upload = doc.createElement('input');
    upload.type = 'file';
    upload.hidden = true;
    upload.accept = 'image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm';

    const styleEl = el('style', '', DOCK_STYLE_CSS);
    shadow.append(styleEl, panel, upload);
    doc.body.append(host);

    const button = (cls, label, run, ...content) => {
      const b = el('button', cls, ...(content.length ? content : [label]));
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.onclick = run;
      return b;
    };
    const pressed = (b, on) => {
      b.setAttribute('aria-pressed', String(Boolean(on)));
      return b;
    };
    const actionBtn = (name, label, run) => {
      const b = button('icon-button', label, run, icon(name, 16));
      b.title = label;
      return b;
    };
    const toggle = (label, on, run, help = '') => {
      const b = button('switch', label, () => run(!on), el('span'));
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', String(Boolean(on)));
      if (help) b.title = help;
      return b;
    };
    const line = (label, control) => el('div', 'setting', typeof label === 'string' ? el('span', 'setting-label', label) : label, control);
    const card = (...items) => el('section', 'dock-group', ...items);
    const heading = (label, end) => el('div', 'section-head', el('h3', '', label), end);
    const note = (msg) => el('p', 'hint', msg);
    const segments = (label, pairs, current, pick, cls = '') => {
      const bar = el('div', 'segments ' + cls);
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', label);
      for (const [val, title] of pairs) {
        bar.append(pressed(button('segment', title, () => pick(val)), current === val));
      }
      return bar;
    };
    const slider = (title, value, max, onChange, unit = '%') => {
      const control = doc.createElement('input');
      control.type = 'range';
      control.className = 'slider';
      control.min = '0';
      control.max = String(max);
      control.value = String(value);
      control.setAttribute('aria-label', title);
      const output = doc.createElement('output');
      output.className = 'metric';
      const syncUi = () => {
        control.style.setProperty('--amount', (Number(control.value) / max) * 100 + '%');
        output.textContent = control.value + unit;
      };
      syncUi();
      control.oninput = () => {
        syncUi();
        onChange(Number(control.value), false);
      };
      control.onchange = () => {
        syncUi();
        onChange(Number(control.value), true);
      };
      return el('label', 'range-row', el('span', '', title), control, output);
    };

    const tabInfo = () => [
      ['appearance', tr('外观', 'Look')],
      ['themes', tr('主题', 'Themes')],
      ['workspace', tr('工作区', 'Work')],
      ['wallpaper', tr('壁纸', 'Gallery')],
      ['motion', tr('动效', 'Motion')],
      ['mascot', tr('伙伴', 'Pets')],
      ['system', tr('系统', 'System')],
    ];

    function toast(message, actionLabel, run) {
      clearTimeout(toastTimer);
      notice.hidden = false;
      notice.replaceChildren(el('span', '', message));
      if (actionLabel) {
        notice.append(
          button('text-button', actionLabel, () => {
            notice.hidden = true;
            run?.();
          }),
        );
      }
      toastTimer = setTimeout(() => {
        notice.hidden = true;
      }, actionLabel ? 6000 : 2800);
    }

    function dismissConfirm() {
      confirmNode?.remove();
      confirmNode = null;
    }

    function ask(message, yesLabel, onConfirm) {
      dismissConfirm();
      const cancel = button('chip', tr('取消', 'Cancel'), dismissConfirm);
      const ok = button('chip primary', yesLabel, () => {
        dismissConfirm();
        onConfirm();
      });
      confirmNode = el('div', 'question', el('div', 'dock-group', el('strong', '', message), el('div', 'wrap', cancel, ok)));
      panel.append(confirmNode);
    }

    function syncDockSpace() {
      const cfg = getConfig();
      const max = win.innerWidth - 680;
      const w = Math.max(380, Math.min(560, Number(lastWidth || cfg.dockWidth || 424)));
      const split = open && cfg.enabled && cfg.keepOpen && max >= 380;
      const space = split ? Math.min(max, w) : 0;
      handle.setAttribute('aria-label', tr('面板宽度', 'Dock width'));
      handle.setAttribute('aria-valuenow', String(w));
      if (space > 0) {
        doc.documentElement.setAttribute('data-orca-prism-docked', '1');
        doc.documentElement.style.setProperty('--op-dock-space', space + 'px');
      } else {
        doc.documentElement.removeAttribute('data-orca-prism-docked');
        doc.documentElement.style.removeProperty('--op-dock-space');
      }
      host.style.setProperty('--op-dock-user-width', (space || w) + 'px');
    }

    function requestEngineGallery() {
      if (activeTab === 'wallpaper' && !win.__orcaPrismEnginePanel) {
        sendHost({ type: 'engineGallery' });
      }
    }

    function hideTab(id, hidden) {
      if (id === 'system') return;
      const cfg = getConfig();
      const set = new Set(Array.isArray(cfg.hiddenTabs) ? cfg.hiddenTabs : []);
      if (hidden) set.add(id);
      else set.delete(id);
      if (set.has(activeTab)) activeTab = 'system';
      patchConfig({ hiddenTabs: [...set] });
      if (hidden) {
        const label = tabInfo().find((t) => t[0] === id)?.[1] || id;
        toast(label + tr('页签已隐藏', ' tab hidden'), tr('撤销', 'Undo'), () => {
          hideTab(id, false);
          showTab(id);
        });
      }
    }

    function showTab(id) {
      const cfg = getConfig();
      const hiddenTabs = Array.isArray(cfg.hiddenTabs) ? cfg.hiddenTabs : [];
      if (!Object.hasOwn(viewBuilders, id) || hiddenTabs.includes(id) || confirmNode) return;
      activeTab = id;
      render();
      if (!open) return;
      requestEngineGallery();
      main.scrollTop = 0;
      rail.querySelector('.is-active')?.focus({ preventScroll: true });
    }

    function themesView() {
      const cfg = getConfig();
      const auto = cfg.surfacePreset === 'auto';
      const activeKey = getEffectiveSurface().preset;
      let activeName;
      const themeGrid = el('div', 'theme-grid');
      const choose = (key, name) => {
        if (key === cfg.surfacePreset && cfg.enabled) return;
        patchConfig({ enabled: true, surfacePreset: key });
        toast(tr('已切换至', 'Switched to ') + name, tr('撤销', 'Undo'), () => {
          patchConfig({ surfacePreset: cfg.surfacePreset, enabled: cfg.enabled });
        });
      };
      for (const [key, name, description] of [
        ['obsidian-dark', tr('深空黑曜', 'Obsidian'), tr('冷黑底色，钴蓝高光', 'Cool black with cobalt')],
        ['crystal-light', tr('白昼冷晶', 'Crystal'), tr('冰蓝侧栏，冷白画布', 'Ice blue on cool white')],
        ['warm-dark', tr('暖炭玄岩', 'Charcoal'), tr('暖灰底色，柔和铜橙', 'Amber on charcoal')],
        ['alabaster-light', tr('暖白画册', 'Alabaster'), tr('象牙纸色，赤陶点缀', 'Terracotta on ivory')],
        ['titanium-dark', tr('钛晶深蓝', 'Titanium'), tr('靛蓝夜色，清亮青光', 'Cyan on midnight blue')],
        ['nebula-light', tr('星云钛白', 'Nebula'), tr('淡紫雾面，蓝灰文字', 'Blue ink on soft lilac')],
      ]) {
        const dark = key.endsWith('-dark');
        const selected = activeKey === key;
        if (selected) activeName = name;
        const preview = el(
          'div',
          'model',
          el('div', 'model-side', el('i'), el('i'), el('i')),
          el('div', 'model-chat', el('b'), el('i'), el('i'), el('div', 'model-input', el('span'))),
        );
        const label = el('span', 'model-name', icon(dark ? 'moon' : 'sun', 14), name, selected && el('span', 'checked', icon('check', 12)));
        const btn = pressed(
          button('theme-card', name, () => choose(key, name), preview, label, el('span', 'theme-caption', description)),
          selected,
        );
        btn.dataset.themeKey = key;
        themeGrid.append(btn);
      }

      const followLbl = tr('跟随 Orca', 'Follow Orca');
      return [
        heading(tr('主题画廊', 'Theme gallery'), el('label', 'mini-switch', followLbl,
          toggle(followLbl, auto, (on) => choose(on ? 'auto' : activeKey, on ? followLbl : activeName)))),
        themeGrid,
        note(tr('只切换界面配色，不改写 Orca 的原生主题与终端设置。', 'Changes the interface only. Orca’s saved app and terminal themes stay intact.')),
      ];
    }

    function appearanceView() {
      const cfg = getConfig();
      const titleLbl = tr('沉浸式标题栏', 'Immersive title bar');
      const titleCard = card(
        line(titleLbl, toggle(titleLbl, cfg.immersiveTitle !== false, (v) => patchConfig({ immersiveTitle: v }))),
        cfg.immersiveTitle !== false &&
          segments(
            tr('标题栏样式', 'Title style'),
            [
              ['clear', tr('通透', 'Clear')],
              ['mist', tr('磨砂', 'Frosted')],
              ['veil', tr('沉浸', 'Focus')],
            ],
            cfg.titleStyle || 'veil',
            (v) => patchConfig({ titleStyle: v }),
            'wide',
          ),
        cfg.immersiveTitle !== false &&
          note(
            !cfg.wallpaper?.enabled
              ? tr('开启壁纸后，画面会延伸至窗口顶端。', 'Enable wallpaper to extend it to the title bar.')
              : cfg.titleStyle === 'clear'
                ? tr('壁纸直接延伸至窗口顶端。', 'Wallpaper extends cleanly to the top edge.')
                : cfg.titleStyle === 'mist'
                  ? tr('柔化顶部标题栏背景，保持按钮清晰。', 'Softly frosts the top bar while keeping buttons crisp.')
                  : tr('标题栏常驻，悬停或聚焦时提亮。', 'Subtle top veil that brightens on hover or focus.'),
          ),
      );

      return [materialSettings(cfg), titleCard, opticsSettings(cfg)];
    }

    function workspaceView() {
      const cfg = getConfig();
      const reading = card(
        heading(tr('对话阅读', 'Reading')),
        line(tr('长代码块折叠按钮', 'Code folding'), toggle(tr('代码折叠', 'Code folding'), cfg.codeFolding !== false, (codeFolding) => patchConfig({ codeFolding }))),
        note(tr('显示吸顶栏，完成输出的代码满 48 行后可手动折叠。', 'Sticky headers with manual folding for completed blocks of 48 lines or more.')),
        line(tr('在提问之间跳转', 'Jump between prompts'), toggle(tr('提问导航', 'Prompt navigation'), cfg.turnNavigation !== false, (turnNavigation) => patchConfig({ turnNavigation }))),
        line(tr('上一条 / 下一条', 'Previous / next'), el('kbd', '', 'Alt + ↑ / ↓')),
      );
      const periodic = button('chip', tr('元素周期表', 'Periodic'), () => runAction('periodic'));
      periodic.disabled = cfg.periodicPickerMode === 'off' || !cfg.enabled;
      const effort = button('chip', tr('推理水晶轨', 'Effort'), () => runAction('effort'));
      effort.disabled = !cfg.effortSlider || !cfg.enabled;
      const teleCard = card(
        heading(tr('对话用量与模型控件', 'Usage & Model Controls')),
        line(tr('晶石徽标与底栏遥测条', 'Telemetry strip & badges'), toggle(tr('底栏遥测条', 'Telemetry strip'), cfg.telemetryBar, (v) => patchConfig({ telemetryBar: v, modelBadge: v }))),
        line(tr('Compact 压缩顾问', 'Compact advisor'), toggle(tr('Compact 压缩顾问', 'Compact advisor'), cfg.compactAdvisor, (v) => patchConfig({ compactAdvisor: v }))),
        line(
          tr('元素周期表选择器', 'Periodic picker'),
          segments(
            tr('元素周期表', 'Periodic picker'),
            [
              ['standard', '2D'],
              ['keyboard3d', '3D'],
              ['off', tr('关闭', 'Off')],
            ],
            cfg.periodicPickerMode || 'standard',
            (v) => patchConfig({ periodicPickerMode: v }),
          ),
        ),
        line(tr('星空推理滑块 & 水晶条', 'Starfield effort slider'), toggle(tr('推理滑块', 'Effort slider'), cfg.effortSlider, (v) => patchConfig({ effortSlider: v }))),
        el(
          'div',
          'tricks',
          periodic,
          effort,
          button('chip', tr('实体试管', 'Vial'), () => runAction('vial')),
        ),
      );

      return [reading, teleCard];
    }

    function materialSettings(cfg) {
      const swatches = el('div', 'swatches');
      for (const [k, lbl] of [
        ['follow', tr('随主题', 'Theme')],
        ['cobalt', tr('钴蓝', 'Cobalt')],
        ['iris', tr('鸢尾', 'Iris')],
        ['amber', tr('琥珀', 'Amber')],
        ['mono', tr('银灰', 'Silver')],
        ['warm', tr('暖琥珀', 'Warm')],
      ]) {
        const b = pressed(button('dot', lbl, () => patchConfig({ accentTone: k }), cfg.accentTone === k ? icon('check', 13) : el('i')), cfg.accentTone === k);
        b.title = lbl;
        b.dataset.tone = k;
        swatches.append(b);
      }
      const tintStrip = el('div', 'tint-strip', el('i'), el('i'), el('i'), el('i'));
      const autoTintOn = cfg.autoTint !== false && cfg.accentTone === 'follow';

      return card(
        line(
          el('span', 'tint-label', el('span', 'setting-label', tr('壁纸智能取色', 'Wallpaper colors')), tintStrip),
          toggle(tr('壁纸智能取色', 'Wallpaper colors'), autoTintOn, (on) => patchConfig(on ? { accentTone: 'follow', autoTint: true } : { autoTint: false })),
        ),
        line(tr('强调色', 'Accent'), swatches),
        line(tr('液态玻璃', 'Liquid glass'), toggle(tr('液态玻璃', 'Liquid glass'), cfg.liquidGlass !== false, (v) => patchConfig({ liquidGlass: v }))),
        cfg.liquidGlass !== false &&
          slider(tr('折射强度', 'Refraction'), Number(cfg.glassStrength ?? 58), 100, (v, save) => patchConfig({ glassStrength: v }, { persist: save })),
        line(
          tr('气泡材质', 'Message style'),
          segments(
            tr('气泡材质', 'Message style'),
            [
              ['prism', tr('棱镜', 'Prism')],
              ['aura', tr('柔雾', 'Mist')],
              ['classic', tr('经典', 'Classic')],
            ],
            cfg.bubbleStyle || 'prism',
            (v) => patchConfig({ bubbleStyle: v }),
          ),
        ),
        line(
          tr('圆角', 'Corners'),
          segments(
            tr('圆角', 'Corners'),
            [
              ['sharp', tr('利落', 'Crisp')],
              ['balanced', tr('均衡', 'Balanced')],
              ['soft', tr('圆润', 'Soft')],
            ],
            cfg.cornerStyle || 'balanced',
            (v) => patchConfig({ cornerStyle: v }),
          ),
        ),
      );

    }

    function opticsSettings(cfg) {
      return card(
        line(tr('对话地平线呼吸光晕', 'Horizon glow'), toggle(tr('呼吸光晕', 'Horizon glow'), cfg.convAura, (v) => patchConfig({ convAura: v }))),
        line(tr('输入框棱镜流光', 'Composer prism rim'), toggle(tr('棱镜流光', 'Prism rim'), cfg.prismRim, (v) => patchConfig({ prismRim: v }))),
        slider(
          tr('光效强度', 'Intensity'),
          Math.round(Number(cfg.ambientIntensity ?? 1) * 100),
          100,
          (v, save) => patchConfig({ ambientIntensity: Math.round(v) / 100 }, { persist: save }),
        ),
        line(tr('对话矩阵字符波纹', 'Character ripples'), toggle(tr('字符波纹', 'Character ripples'), cfg.convRipple, (v) => patchConfig({ convRipple: v }))),
      );
    }

    function wallpaperView() {
      const cfg = getConfig();
      const wp = cfg.wallpaper || {};
      const scenesApi = win.__orcaPrismWallpaperScenes;
      const wpRuntime = getWallpaperRuntime?.();
      const thumbs = getWallpaperThumbs?.() || {};
      const poster = getSpectrumPoster?.() || '';
      const active = wp.scene || wp.file || '';

      const updateWp = (patch, persist = true) => {
        patchConfig({ wallpaper: patch }, { persist });
      };

      const sceneMeta = scenesApi?.SCENE_META || [];
      const items = [
        { key: SPECTRUM_FILE, name: tr('极光流光', 'Prism Spectrum'), media: { file: SPECTRUM_FILE, name: '极光流光', mime: 'video/mp4' }, featured: true },
        ...sceneMeta.map((m) => ({ key: m.key, name: isZh() ? m.zh : m.en, scene: true })),
        ...(Array.isArray(wp.library) ? wp.library : []).map((m) => ({ key: m.file, name: m.name, media: m })),
      ];

      const filterTabs = segments(
        tr('图库', 'Gallery'),
        [
          ['all', tr('精选', 'Scenes')],
          ['local', tr('本地', 'Local')],
          ['favorites', tr('收藏', 'Saved')],
          ['recent', tr('最近', 'Recent')],
        ],
        galleryFilter,
        (v) => {
          galleryFilter = v;
          render();
        },
        'wide',
      );

      const favs = Array.isArray(wp.favorites) ? wp.favorites : [];
      const recents = Array.isArray(wp.recent) ? wp.recent : [];
      const list =
        galleryFilter === 'all'
          ? items.filter((x) => x.scene || x.featured)
          : galleryFilter === 'local'
            ? items.filter((x) => x.media && !x.featured)
            : (galleryFilter === 'favorites' ? favs : recents)
                .map((k) => items.find((x) => x.key === k))
                .filter(Boolean);

      const grid = el('div', 'scene-grid');
      for (const item of list) {
        const selected = item.key === active && wp.enabled;
        const isFav = favs.includes(item.key);
        const thumbUrl = item.featured
          ? poster
          : item.scene
            ? scenesApi?.renderSceneDataUrl?.(item.key, false, doc) || ''
            : thumbs[item.key] || (!item.media?.mime?.startsWith('video/') ? wpRuntime?.getPreviewUrl?.(item.key) : '');

        const tile = el('div', item.featured ? 'scene-tile featured-video' : 'scene-tile');
        const applyTile = () => {
          win.__orcaPrismEnginePanel?.disable?.();
          const nextRecent = [item.key, ...recents.filter((x) => x !== item.key)].slice(0, 12);
          patchConfig({
            enabled: true,
            wallpaper: {
              ...wp,
              enabled: true,
              scene: item.scene ? item.key : '',
              recent: nextRecent,
              ...(item.media
                ? {
                    file: item.media.file,
                    name: item.media.name,
                    mime: item.media.mime,
                    kind: item.media.mime?.startsWith('video/') ? 'video' : 'image',
                  }
                : { file: '', name: '', mime: '', kind: 'none' }),
            },
          });
          if (item.media) sendHost({ type: 'requestWallpaperSync' });
        };

        const mediaNode = thumbUrl ? el('img') : icon(item.media?.mime?.startsWith('video/') ? 'play' : 'wallpaper', 22);
        if (thumbUrl) {
          mediaNode.src = thumbUrl;
          mediaNode.alt = '';
        }
        const pickBtn = pressed(
          button('preview', item.name, applyTile, mediaNode, el('span', 'scene-name', item.name), selected && el('span', 'checked', icon('check', 12))),
          selected,
        );
        if (item.featured) {
          pickBtn.append(el('span', 'scene-video-label', icon('play', 11), tr('视频 · 0:12', 'Video · 0:12')));
        }
        const likeBtn = pressed(
          actionBtn('heart', (isFav ? tr('取消收藏 ', 'Unsave ') : tr('收藏 ', 'Save ')) + item.name, () => {
            updateWp({ favorites: isFav ? favs.filter((f) => f !== item.key) : [item.key, ...favs] });
          }),
          isFav,
        );
        tile.append(pickBtn, likeBtn);
        if (galleryFilter === 'recent') {
          tile.append(actionBtn('close', tr('从最近移除 ', 'Remove from recent: ') + item.name, () => {
            updateWp({ recent: recents.filter((k) => k !== item.key) });
            toast(tr('已从最近移除', 'Removed from recent'), tr('撤销', 'Undo'), () => {
              const current = getConfig().wallpaper.recent;
              if (current.includes(item.key)) return;
              const recent = current.slice();
              recent.splice(recents.indexOf(item.key), 0, item.key);
              updateWp({ recent: recent.slice(0, 12) });
            });
          }));
        }
        if (item.media && !item.featured && galleryFilter === 'local') {
          tile.append(
            actionBtn('close', tr('移除 ', 'Remove ') + item.name, () =>
              ask(tr('从图库移除这张壁纸？', 'Remove from library?'), tr('移除', 'Remove'), () => sendHost({ type: 'wallpaperClear', file: item.key })),
            ),
          );
        }
        grid.append(tile);
      }

      const wpPower = toggle(tr('壁纸画廊', 'Wallpaper'), Boolean(wp.enabled), (v) => updateWp({ enabled: v }));
      wpPower.disabled = !active;
      const uploadLbl = tr('导入图片或视频', 'Import image or video');
      const uploadBtn = button('upload', uploadLbl, () => upload.click(), icon('upload', 15), uploadLbl);
      uploadBtn.disabled = busy;

      const emptyMsg =
        galleryFilter === 'local'
          ? tr('可导入 25 MB 内的图片（PNG/JPG/WebP/GIF/AVIF）或 50 MB 内的视频（MP4/WebM）。', 'Import images up to 25 MB or videos up to 50 MB.')
          : galleryFilter === 'favorites'
            ? tr('点击壁纸右上角心形即可收藏。', 'Click the heart icon on any wallpaper to save it.')
            : tr('使用过的壁纸会出现在这里。', 'Recently used wallpapers appear here.');

      const gallerySection = el(
        'section',
        'themes',
        heading(tr('壁纸画廊', 'Wallpapers'), wpPower),
        filterTabs,
        list.length ? grid : note(emptyMsg),
        uploadBtn,
      );

      // Wallpaper Engine 独立插槽：后台服务发现本机 Steam Wallpaper Engine 后自动渲染至此
      const weSlot = el('div');
      weSlot.id = 'orca-prism-we-slot';
      if (!win.__orcaPrismEnginePanel) {
        const refreshWeBtn = button('chip', tr('扫描本机 Wallpaper Engine', 'Scan Wallpaper Engine'), () => {
          sendHost({ type: 'engineGallery' });
          toast(tr('正在扫描本机 Steam Wallpaper Engine 壁纸库…', 'Scanning local Wallpaper Engine library…'));
        });
        weSlot.append(
          card(
            heading('Wallpaper Engine', refreshWeBtn),
            note(tr('自动发现本机 Steam 创意工坊与自定义项目，支持视频、动态场景与独立音轨。', 'Auto-discovers local Steam Workshop & custom projects (video, live scene, audio).')),
          ),
        );
      }

      const opticsCard = card(
        heading(tr('光学调节', 'Optics')),
        slider(tr('底色遮罩', 'Tint'), Number(wp.dim ?? 28), 90, (v, s) => updateWp({ dim: v }, s), '%'),
        slider(tr('景深模糊', 'Blur'), Number(wp.blur ?? 3), 24, (v, s) => updateWp({ blur: v }, s), 'px'),
        slider(tr('面板浓度', 'Panels'), Number(wp.panelAlpha ?? 56), 100, (v, s) => updateWp({ panelAlpha: v }, s), '%'),
        slider(tr('气泡浓度', 'Bubbles'), Number(wp.bubbleAlpha ?? 54), 100, (v, s) => updateWp({ bubbleAlpha: v }, s), '%'),
        slider(tr('对话蒙版', 'Chat mask'), Number(wp.convOverlay ?? 18), 100, (v, s) => updateWp({ convOverlay: v }, s), '%'),
      );

      const layoutCard = card(
        line(
          tr('填充方式', 'Fit'),
          segments(
            tr('填充方式', 'Fit'),
            [
              ['cover', tr('铺满', 'Cover')],
              ['contain', tr('完整', 'Contain')],
            ],
            wp.fit || 'cover',
            (v) => updateWp({ fit: v }),
          ),
        ),
        segments(
          tr('对齐', 'Align'),
          [
            ['left', '←'],
            ['top', '↑'],
            ['center', tr('居中', 'Center')],
            ['bottom', '↓'],
            ['right', '→'],
          ],
          wp.position || 'center',
          (v) => updateWp({ position: v }),
          'wide',
        ),
        line(tr('失焦时暂停视频', 'Pause video on blur'), toggle(tr('失焦暂停视频', 'Pause on blur'), wp.pauseOnBlur !== false, (v) => updateWp({ pauseOnBlur: v }))),
      );

      return [gallerySection, weSlot, opticsCard, layoutCard];
    }

    function motionView() {
      const cfg = getConfig();
      const sanitizeFont = win.__orcaPrismLiquidGlass?.sanitizeFontValue || ((v) => String(v || 'default').trim() || 'default');

      const fontCard = (key, title, sample, presets) => {
        const preview = el('p', 'font-sample', sample);
        if (cfg[key] && cfg[key] !== 'default') preview.style.fontFamily = cfg[key];
        else if (key === 'codeFont') preview.style.fontFamily = 'var(--font-mono)';
        const input = doc.createElement('input');
        input.className = 'font-input';
        input.placeholder = tr('输入本机字体名称', 'Local font family name');
        input.value = cfg[key] && cfg[key] !== 'default' ? cfg[key] : '';
        input.onchange = () => patchConfig({ [key]: sanitizeFont(input.value) });
        const chips = el(
          'div',
          'wrap',
          ...['default', ...presets].map((val) =>
            pressed(button('chip', val === 'default' ? tr('默认', 'Default') : val, () => patchConfig({ [key]: val })), (cfg[key] || 'default') === val),
          ),
        );
        return card(heading(title), preview, input, chips);
      };

      return [
        card(
          heading(tr('动效与流式编排', 'Motion & Streaming')),
          segments(
            tr('动效强度', 'Motion'),
            [
              ['off', tr('关闭', 'Off')],
              ['subtle', tr('轻柔', 'Subtle')],
              ['standard', tr('标准', 'Standard')],
              ['ultra', tr('极速', 'Ultra')],
            ],
            cfg.motionLevel || 'ultra',
            (v) => patchConfig({ motionLevel: v }),
            'wide',
          ),
          line(tr('平滑光标', 'Smooth caret'), toggle(tr('平滑光标', 'Smooth caret'), cfg.smoothCaret !== false, (v) => patchConfig({ smoothCaret: v }))),
          line(tr('流式羽化 & 思考分隔线', 'Stream choreography'), toggle(tr('流式编排', 'Stream choreography'), cfg.streamChoreography !== false, (v) => patchConfig({ streamChoreography: v }))),
        ),
        card(
          heading(tr('智能节能与性能', 'Smart Power Saving')),
          line(tr('Prism 轻量模式', 'Lightweight Prism'), toggle(tr('轻量模式', 'Lightweight mode'), Boolean(cfg.performanceMode), (v) => patchConfig({ performanceMode: v }))),
          line(tr('简化 Orca 界面过渡', 'Reduce Orca motion'), toggle(tr('简化过渡', 'Reduce motion'), Boolean(cfg.reduceHostMotion), (v) => patchConfig({ reduceHostMotion: v }))),
          line(tr('切换窗口时暂停动效', 'Pause effects on blur'), toggle(tr('失焦暂停', 'Pause on blur'), cfg.blurSaver !== false, (v) => patchConfig({ blurSaver: v }))),
          line(tr('滚动时暂停视频', 'Pause video while scrolling'), toggle(tr('滚动暂停视频', 'Freeze on scroll'), cfg.freezeOnScroll !== false, (v) => patchConfig({ freezeOnScroll: v }))),
          line(tr('打字时暂停视频', 'Pause video while typing'), toggle(tr('打字暂停视频', 'Input priority'), cfg.inputPriority !== false, (v) => patchConfig({ inputPriority: v }))),
          line(tr('最小化时深度休眠', 'Free effects when hidden'), toggle(tr('深度休眠', 'Deep sleep'), cfg.deepSleep !== false, (v) => patchConfig({ deepSleep: v }))),
        ),
        fontCard('uiFont', tr('界面字体', 'Interface font'), tr('光线穿过棱镜 Aa 0123', 'Light through glass Aa 0123'), ['Segoe UI Variable Text', 'Microsoft YaHei UI', 'Inter']),
        fontCard('codeFont', tr('代码字体', 'Code font'), 'const hue = x => x * 360 != 0', ['Cascadia Code', 'JetBrains Mono', 'Consolas']),
        card(line(tr('代码连字', 'Code ligatures'), toggle(tr('代码连字', 'Code ligatures'), cfg.codeLigatures !== false, (v) => patchConfig({ codeLigatures: v })))),
      ];
    }

    function mascotView() {
      const cfg = getConfig();
      const mascotOn = cfg.mascot !== 'off';
      const rosters = [
        ['r:c1,w1', tr('螃蟹 + 虎鲸', 'Clawd + Whale')],
        ['r:c1,k1', tr('螃蟹 + 小猫', 'Clawd + Cat')],
        ['r:c1,k1,d1,w1', tr('四宠全家桶', 'All 4 Pets')],
        ['r:c1,w1+m', tr('双宠 + 迷你蟹', 'Pair + Minis')],
        ['r:w1', tr('仅小虎鲸', 'Whale')],
        ['r:c1', tr('仅小螃蟹', 'Clawd')],
        ['r:k1', tr('仅小猫', 'Cat')],
        ['r:d1', tr('仅小龙', 'Dragon')],
      ];
      const habitats = [
        ['auto', tr('昼夜自动', 'Auto')],
        ['crystal', tr('棱镜水晶', 'Crystal')],
        ['starjar', tr('星光瓶', 'Star jar')],
        ['campfire', tr('温暖篝火', 'Campfire')],
        ['lamp', tr('小台灯', 'Lamp')],
        ['coffee', tr('热咖啡', 'Coffee')],
        ['vinyl', tr('黑胶唱片', 'Vinyl')],
      ];

      return [
        card(
          heading(tr('像素伙伴', 'Pixel companions'), toggle(tr('像素伙伴', 'Pixel companions'), mascotOn, (on) => patchConfig({ mascot: on ? 'r:c1,w1' : 'off' }))),
          el('div', 'wrap', ...rosters.map(([val, lbl]) => pressed(button('chip', lbl, () => patchConfig({ enabled: true, mascot: val })), cfg.mascot === val))),
        ),
        card(
          heading(tr('停靠位置与互动', 'Dock & Play')),
          segments(
            tr('停靠位置', 'Dock'),
            [
              ['composer', tr('输入框顶部', 'Composer')],
              ['dock', tr('工作区底部', 'Bottom')],
              ['right', tr('右下角', 'Corner')],
            ],
            cfg.mascotDock || 'composer',
            (v) => patchConfig({ mascotDock: v }),
            'wide',
          ),
          el(
            'div',
            'tricks',
            button('chip', tr('投喂甜甜圈', 'Feed Donut'), () => runAction('feed')),
            button('chip', tr('摸摸桌宠', 'Poke'), () => runAction('poke')),
            button('chip', tr('刷新舞台', 'Refresh'), () => runAction('rebuildMascot')),
          ),
        ),
        card(
          heading(tr('栖息地小道具灯', 'Desk ornaments')),
          el('div', 'wrap', ...habitats.map(([val, lbl]) => pressed(button('chip', lbl, () => patchConfig({ habitatMode: val })), (cfg.habitatMode || 'auto') === val))),
        ),
      ];
    }

    function systemView() {
      const cfg = getConfig();
      const hiddenTabs = Array.isArray(cfg.hiddenTabs) ? cfg.hiddenTabs : [];
      return [
        card(
          line(tr('启用 Obsidian Prism', 'Enable Obsidian Prism'), toggle(tr('总开关', 'Enable Prism'), cfg.enabled, (v) => patchConfig({ enabled: v }))),
          line(
            tr('界面语言', 'Language'),
            segments(
              tr('界面语言', 'Language'),
              [
                ['auto', tr('自动', 'Auto')],
                ['zh-CN', '中文'],
                ['en', 'EN'],
              ],
              cfg.language || 'auto',
              (v) => patchConfig({ language: v }),
            ),
          ),
          line(
            tr('面板宽度', 'Dock width'),
            button('chip', (cfg.dockWidth || 424) + ' px', () => {
              lastWidth = 424;
              patchConfig({ dockWidth: 424 });
              syncDockSpace();
            }),
          ),
        ),
        card(
          heading(tr('显示页签', 'Visible tabs')),
          ...tabInfo()
            .slice(0, -1)
            .map(([id, lbl]) => line(lbl, toggle(lbl, !hiddenTabs.includes(id), (show) => hideTab(id, !show)))),
          note(tr('右键点击右侧页签也可以快速隐藏。', 'Right-click any tab on the right rail to hide it.')),
        ),
        card(
          heading(tr('快捷键', 'Keyboard'), icon('keyboard', 15)),
          line(tr('开关 Prism Dock', 'Toggle dock'), el('kbd', '', 'Alt + Shift + P')),
          line(tr('切换页签', 'Switch tab'), el('kbd', '', '1 – ' + tabInfo().length)),
          line(tr('收起面板', 'Close'), el('kbd', '', 'Esc')),
          line(tr('紧急关闭 Wallpaper Engine', 'Disable Wallpaper Engine'), el('kbd', '', 'Alt + Shift + W')),
        ),
        card(
          heading('Orca Obsidian Prism', el('span', 'metric', 'GPL-3.0')),
          note(tr('非官方社区适配版 · 上游致谢 RMvdesi/obsidian-prism 与 XiGuaOhh/codex-prism', 'Unofficial community port · Upstream credits: RMvdesi/obsidian-prism & XiGuaOhh/codex-prism')),
        ),
        button('upload', tr('重置外观设置', 'Reset appearance'), () =>
          ask(tr('恢复默认外观设置？壁纸库与收藏将保留。', 'Restore default appearance? Wallpapers and favorites will be kept.'), tr('重置', 'Reset'), () => {
            resetAppearance?.();
            toast(tr('已恢复默认外观', 'Appearance reset'));
          }),
        ),
      ];
    }

    const viewBuilders = {
      appearance: appearanceView,
      themes: themesView,
      workspace: workspaceView,
      wallpaper: wallpaperView,
      motion: motionView,
      mascot: mascotView,
      system: systemView,
    };

    function syncHostThemeAttrs() {
      const cfg = getConfig();
      const surf = getEffectiveSurface();
      host.dataset.theme = surf.dark ? 'dark' : 'light';
      host.dataset.palette = surf.palette || 'obsidian';
      host.dataset.lightPaper = surf.lightPreset || 'crystal';
      host.dataset.accent = cfg.accentTone || 'follow';
      host.dataset.lang = isZh() ? 'zh-CN' : 'en';
      if (isWallpaperTinted?.()) host.setAttribute('data-tinted', '1');
      else host.removeAttribute('data-tinted');
      lastWidth = Number(cfg.dockWidth) || 424;
      syncDockSpace();
    }

    function render() {
      if (destroyed) return;
      syncHostThemeAttrs();
      if (!open) return;

      const cfg = getConfig();
      const hiddenTabs = Array.isArray(cfg.hiddenTabs) ? cfg.hiddenTabs : [];
      if (hiddenTabs.includes(activeTab)) activeTab = 'system';
      const focused = shadow.activeElement;
      const section = [head, rail, main].find((el) => el.contains(focused));
      panel.dataset.activeTab = activeTab;

      const tabs = tabInfo();
      const tabTitle = tabs.find((t) => t[0] === activeTab)?.[1] || '';
      const pinBtn = pressed(
        actionBtn('pin', tr('固定面板', 'Pin dock'), () => patchConfig({ keepOpen: !cfg.keepOpen })),
        Boolean(cfg.keepOpen),
      );
      const masterSwitch = toggle(tr('总开关', 'Enable Prism'), Boolean(cfg.enabled), (v) => patchConfig({ enabled: v }));
      const closeBtn = actionBtn('close', tr('关闭', 'Close'), () => setOpen(false));
      head.replaceChildren(
        el('div', 'dock-head-top', el('h2', 'dock-title', mark(), 'Prism Dock', el('small', '', tabTitle)), el('div', 'dock-head-actions', pinBtn, masterSwitch, closeBtn)),
      );

      const topGroup = el('div', 'rail-top-group');
      const bottomGroup = el('div', 'rail-bottom-group');
      for (const [idx, [id, lbl]] of tabs.entries()) {
        if (hiddenTabs.includes(id)) continue;
        const b = button('rail-btn' + (id === activeTab ? ' is-active' : ''), lbl, () => showTab(id), icon(id, 18), el('span', '', lbl));
        b.dataset.tab = id;
        b.setAttribute('aria-current', id === activeTab ? 'page' : 'false');
        b.setAttribute('aria-keyshortcuts', String(idx + 1));
        b.title = `${lbl} · ${idx + 1}` + (id === 'system' ? '' : tr(' · 右键隐藏', ' · Right-click to hide'));
        if (id !== 'system') {
          b.oncontextmenu = (ev) => {
            ev.preventDefault();
            hideTab(id, true);
          };
        }
        (id === 'system' ? bottomGroup : topGroup).append(b);
      }
      rail.replaceChildren(topGroup, bottomGroup);

      const scrollTop = main.scrollTop;
      const weCard = activeTab === 'wallpaper' ? shadow.getElementById('prism-wallpaper-engine') : null;
      const nodes = viewBuilders[activeTab]();
      if (!cfg.enabled && activeTab !== 'system') {
        nodes.unshift(button('upload', tr('已暂停 · 点击恢复 Prism', 'Paused · Click to resume'), () => patchConfig({ enabled: true })));
      }
      main.replaceChildren(...nodes);
      if (weCard) {
        const slot = shadow.getElementById('orca-prism-we-slot');
        if (slot) slot.replaceChildren(weCard);
      }
      main.scrollTop = scrollTop;
      if (section && !focused.isConnected) {
        const label = focused.getAttribute('aria-label');
        const next = label && section.querySelector(`[aria-label="${win.CSS.escape(label)}"]`);
        (next || panel).focus({ preventScroll: true });
      }
    }

    function setOpen(next) {
      const target = Boolean(next);
      if (open === target) return;
      open = target;
      host.dataset.dockOpen = open ? '1' : '0';
      syncDockSpace();
      if (open) {
        render();
        requestEngineGallery();
        panel.focus({ preventScroll: true });
      } else {
        dismissConfirm();
        notice.hidden = true;
      }
      onOpenChange?.(open);
    }

    upload.onchange = async () => {
      const file = upload.files?.[0];
      upload.value = '';
      if (!file || busy) return;
      const wpRuntime = getWallpaperRuntime?.();
      if (!wpRuntime?.uploadMediaFile) return;
      busy = true;
      render();
      toast(tr('正在导入壁纸…', 'Importing wallpaper…'));
      try {
        await wpRuntime.uploadMediaFile(file, sendHost);
        toast(tr('壁纸导入成功', 'Wallpaper imported'));
      } catch (err) {
        toast(String(err?.message || tr('壁纸导入失败', 'Import failed')));
      } finally {
        busy = false;
        render();
      }
    };

    handle.onpointerdown = (e) => {
      if (e.button !== 0 || !open) return;
      dragging = { x: e.clientX, initial: panel.offsetWidth };
      handle.setPointerCapture(e.pointerId);
      panel.classList.add('is-resizing');
    };
    handle.onpointermove = (e) => {
      if (!dragging) return;
      lastWidth = Math.max(380, Math.min(560, Math.round(dragging.initial + dragging.x - e.clientX)));
      syncDockSpace();
    };
    handle.onlostpointercapture = () => {
      if (!dragging) return;
      dragging = null;
      panel.classList.remove('is-resizing');
      patchConfig({ dockWidth: lastWidth });
    };
    handle.onkeydown = (ev) => {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault();
      patchConfig({ dockWidth: Math.max(380, Math.min(560, lastWidth + (ev.key === 'ArrowLeft' ? 10 : -10))) });
    };
    handle.ondblclick = () => {
      lastWidth = 424;
      patchConfig({ dockWidth: 424 });
      syncDockSpace();
    };

    const onKeyDown = (ev) => {
      if (destroyed || ev.isComposing || ev.defaultPrevented) return;
      if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && ev.code === 'KeyP') {
        ev.preventDefault();
        ev.stopPropagation();
        if (!ev.repeat) setOpen(!open);
        return;
      }
      if (!open || ev.altKey || ev.ctrlKey || ev.metaKey || !ev.composedPath().includes(host)) return;
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        if (confirmNode) dismissConfirm();
        else setOpen(false);
      } else if (!confirmNode && /^[1-9]$/.test(ev.key)) {
        const target = ev.composedPath?.()[0];
        if (target?.matches?.('input:not([type="range"]), textarea, select')) return;
        const tab = tabInfo()[Number(ev.key) - 1]?.[0];
        if (tab && !getConfig().hiddenTabs?.includes(tab)) {
          ev.preventDefault();
          ev.stopPropagation();
          showTab(tab);
        }
      }
    };

    const onDocPointerDown = (ev) => {
      if (!open || destroyed) return;
      const cfg = getConfig();
      if (cfg.keepOpen) return;
      const path = ev.composedPath?.() || [];
      if (path.includes(host) || path.some((n) => n?.id === 'orca-prism-ctrl-root')) return;
      setOpen(false);
    };

    const onWinResize = () => {
      if (!destroyed) syncDockSpace();
    };

    win.addEventListener('keydown', onKeyDown, true);
    doc.addEventListener('pointerdown', onDocPointerDown, true);
    win.addEventListener('resize', onWinResize, { passive: true });

    syncHostThemeAttrs();

    return {
      host,
      shadow,
      isOpen: () => open,
      setOpen,
      toggle: () => setOpen(!open),
      showTab,
      refresh: () => render(),
      syncTheme: syncHostThemeAttrs,
      notifyError: (reason) => {
        busy = false;
        render();
        toast(reason === 'full' ? tr('壁纸库已满（最多 16 项），请先移除一项', 'Library full (max 16). Remove one first.') : tr('壁纸加载或导入失败', 'Wallpaper load/import failed'));
      },
      destroy() {
        destroyed = true;
        clearTimeout(toastTimer);
        win.removeEventListener('keydown', onKeyDown, true);
        doc.removeEventListener('pointerdown', onDocPointerDown, true);
        win.removeEventListener('resize', onWinResize);
        doc.documentElement.removeAttribute('data-orca-prism-docked');
        doc.documentElement.style.removeProperty('--op-dock-space');
        host.remove();
      },
    };
  }

  return {
    HOST_ID,
    DOCK_STYLE_CSS,
    mountPrismDock,
  };
});
