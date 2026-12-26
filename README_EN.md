<div align="center">

# Orca Obsidian Prism

### Enhanced Community Edition for Orca — Wallpaper Studio · Wallpaper Engine · Prism Dock · Optical Motion Suite

[简体中文](./README.md) | **English**

[![License: GPL-3.0-only](https://img.shields.io/badge/License-GPL--3.0--only-blue.svg)](./LICENSE)
[![Based on: Tisu769871669/orca-obsidian-prism](https://img.shields.io/badge/Based%20on-Tisu769871669%2Forca--obsidian--prism-f59e0b.svg)](https://github.com/Tisu769871669/orca-obsidian-prism)
[![Upstream: RMvdesi/obsidian-prism](https://img.shields.io/badge/Upstream-RMvdesi%2Fobsidian--prism-8b5cf6.svg)](https://github.com/RMvdesi/obsidian-prism)
[![Inspired by: XiGuaOhh/codex-prism](https://img.shields.io/badge/Inspired%20by-XiGuaOhh%2Fcodex--prism-ec4899.svg)](https://github.com/XiGuaOhh/codex-prism)
[![Target: stablyai/orca](https://img.shields.io/badge/Target-stablyai%2Forca%20(MIT)-0ea5e9.svg)](https://github.com/stablyai/orca)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.0.0-22c55e.svg)](https://nodejs.org/)

<br />

![Orca Obsidian Prism Hero Showcase](./docs/images/hero-showcase.png)

*Bundled `Prism-Spectrum` live aurora wallpaper × Matrix character ripple overlay × Transparent Windows caption controls × Liquid glass composer × Shadow DOM Prism Dock*

</div>

---

> **Origin, Attribution & Non-Endorsement Disclaimer**
>
> This standalone repository (`ChibaRie/OrcaObsidianPrism`) is an **enhanced edition built upon and improved from [Tisu769871669/orca-obsidian-prism](https://github.com/Tisu769871669/orca-obsidian-prism)** (`v2.7.1`, the initial unofficial community port of **[Obsidian Prism (`RMvdesi/obsidian-prism`)](https://github.com/RMvdesi/obsidian-prism)** for **[Orca (`stablyai/orca`)](https://github.com/stablyai/orca)**), and adapts Wallpaper Studio, Windows Wallpaper Engine integration, and Shadow DOM Prism Dock concepts from **[XiGuaOhh/codex-prism](https://github.com/XiGuaOhh/codex-prism)** under **GNU General Public License v3.0 only (`GPL-3.0-only`)**.
>
> This project is **not** affiliated with, authorized by, or endorsed by **Tisu769871669**, **RMvdesi / Obsidian Prism**, **XiGuaOhh / codex-prism**, or **Stably AI / Orca**. All upstream optical, physics, and WebGL2 rendering modules in `vendor/` are preserved verbatim with full copyright and license attribution (see [`NOTICE`](./NOTICE) and [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)).

---

## Visual Showcase

### 1. Shadow DOM Prism Dock (Appearance · Wallpaper Studio · Wallpaper Engine)

| Appearance & Optical Materials (Themes / Immersive Titlebar / Smart Tint / Liquid Glass) | Wallpaper Studio & Local Wallpaper Engine (Spectrum Video / 6 Scenes / Optical Sliders) |
| :---: | :---: |
| <img src="./docs/images/dock-appearance.png" alt="Prism Dock Appearance Tab" width="380" /> | <img src="./docs/images/dock-wallpaper.png" alt="Prism Dock Wallpaper Tab" width="380" /> |

### 2. Six Offline Procedural Landscape Scenes (Zero External Dependencies)

![Six Offline Procedural Landscape Scenes](./docs/images/scenes-showcase.png)

### 3. Obsidian Prism Theme Family (6 UI Themes × 16-Color Terminal Themes)

| Obsidian Dark | Warm Charcoal | Daylight / Alabaster |
| :---: | :---: | :---: |
| ![Obsidian Dark](./obsidian-prism-themes/images/prism-aura-obsidian.png) | ![Warm Charcoal](./obsidian-prism-themes/images/prism-aura-warm.png) | ![Daylight Crystal](./obsidian-prism-themes/images/prism-aura-light.png) |

---

## Key Improvements Over `Tisu769871669/orca-obsidian-prism`

Building directly upon [`Tisu769871669/orca-obsidian-prism`](https://github.com/Tisu769871669/orca-obsidian-prism) (`v2.7.1`) while preserving all original optical engines, telemetry, and multi-pool routing:

| Area | `Tisu769871669/orca-obsidian-prism` (`v2.7.1`) | `ChibaRie/OrcaObsidianPrism` (This Repository) |
| :--- | :--- | :--- |
| **Control Center** | Compact floating popover | **Shadow DOM Prism Dock** with seven tabs and pin-to-dock workspace reflow |
| **Wallpaper & Accent** | No wallpaper studio | **Wallpaper Studio**: bundled `Prism-Spectrum` live video, 6 offline procedural landscapes, local image/video import (up to 16 items, thumbnails, favorites, recents), and automatic 4-step readable accent sampling |
| **Wallpaper Engine** | Not included | **Windows Native Integration**: auto-discovers Steam Workshop (`431960`) and `projects/myprojects`, supports native video / large-WebM windowed streaming, scene frame capture, independent audio toggle, and automatic hot-reload re-attach |
| **Chat Wallpaper + Ripples** | Solid background + ripples | **Wallpaper Transparency + Matrix Ripple Compositing**: clears Orca's opaque workspace shell `::before` backing so transparent ripples float harmoniously over live wallpapers with dynamic accent tinting |
| **Windows Caption Controls** | Opaque block behind `— ❐ ✕` | Syncs Orca's native `syncWindowChrome` overlay and top tab strip so Minimize / Maximize / Close seamlessly reveal the live wallpaper |
| **Visual Polish & Power** | Base glass & motion levels | Immersive titlebar (Clear / Mist / Veil), composer liquid-glass refraction, bubble styles (Prism / Mist / Classic), custom UI/code fonts, and smart power-saving controls |
| **Layout & UX Fixes** | Titlebar `Prism` pill could overlap right buttons; composer mascot stage capped at `740px` | Dynamic anchor avoidance for titlebar `Prism` pill; full `1:1` composer-width mascot stage so pixel pets walk and drag all the way to the rightmost edge |

---

## Zero-Invasion Architecture & Compositing Stack

This suite **never modifies any Orca binary or `app.asar` archive**. Everything runs via a local zero-dependency Node.js CDP daemon and cleanly restores on toggle-off or uninstall:

```mermaid
flowchart LR
  subgraph Host["Node.js Background Daemon (Zero External Deps)"]
    D["daemon.mjs<br/>CDP Hot-Reload · Config Persistence"]
    W["wallpaper-store.mjs<br/>Local Library · Zero-Copy Blob Upload"]
    WE["wallpaper-engine/<br/>Steam Workshop Discovery · Video/Scene Feed"]
    T["Read-Only Telemetry & Pool Router<br/>Incremental JSONL · Fail-Closed Proxy"]
  end

  subgraph Renderer["Orca Renderer Compositing Stack (Bottom to Top)"]
    L0["Layer 0 · z-index: -2<br/>#orca-prism-wallpaper-layer<br/>Prism-Spectrum / Scenes / Local / WE"]
    L1["Layer 1 · Readability Scrim<br/>.native-chat-appearance<br/>Tunable Overlay (--op-wp-conv-overlay)"]
    L2["Layer 2 · z-index: -1<br/>#orca-prism-matrix-ripple-layer<br/>Transparent WebGL2/2D Matrix Character Ripples"]
    L3["Layer 3 · Chat & Composer<br/>Frosted Bubbles · Liquid Glass Composer · Full-Width Mascots"]
    L4["Layer 4 · Dock & Native Chrome<br/>Shadow DOM Prism Dock · Transparent titleBarOverlay (— ❐ ✕)"]
  end

  D -->|CDP Runtime / DOM| L0
  W -->|DOM.setFileInputFiles| L0
  WE -->|Direct Video / Scene Frames| L0
  D -->|Live Config & Hot-Reload| L4
  T -->|Read-Only Snapshot| L3
  L0 --> L1 --> L2 --> L3 --> L4
```

---

## Packages Included

| Directory | Role | Highlights |
| :--- | :--- | :--- |
| [`orca-obsidian-prism/`](./orca-obsidian-prism) | **Zero-Invasion CDP Optical UI & Motion Suite** | Injects Wallpaper Studio, Wallpaper Engine, Prism Dock, optical surfaces, 2D/3D periodic picker, effort slider, matrix ripples, physical vial, pixel mascots, and read-only telemetry via local CDP with 100% lossless uninstall. |
| [`obsidian-prism-themes/`](./obsidian-prism-themes) | **Native Orca Theme Plugin (Manifest v2)** | 6 full 79-token Orca UI themes and matching 16-color terminal themes (Obsidian Dark, Warm Charcoal, Titanium Dark, Daylight Crystal, Warm Alabaster, Titanium Nebula). |

---

## Key Features

### 1. Prism Dock, Wallpaper Studio & Wallpaper Engine
- **Prism Dock**: Press `Alt+Shift+P` or click the prism in the left rail (title bar if the rail is hidden). Press `1–7` inside the dock for Look, Themes, Work, Gallery, Motion, Pets, or System. Preferences are saved in `orca-obsidian-prism/user-config.state.json`.
- **Themes**: Preview six palettes and undo a switch within six seconds. Follow Orca restores the native colors without changing terminal preferences. Gallery supports a 0–100% chat mask and undoable removal from Recent.
- **Work**: Sticky code headers with manual folding for completed blocks of 48+ lines. Click the conversation and press `Alt+Up/Down` to navigate loaded prompts in that pane. Toggle these features independently. Enabled pets react to streaming replies.
- **Wallpaper Studio & Smart Accent Sampling**: Includes bundled `Prism-Spectrum` video wallpaper, 6 offline procedural landscapes, local media imports (images up to 25 MB, videos up to 50 MB, library cap 16 with thumbnail cache, favorites, and recents), and automatic 4-step readable accent color extraction.
- **Native Windows Wallpaper Engine Integration**: Discovers local Steam Workshop (`431960`) and `projects/myprojects` wallpapers via registry and `libraryfolders.vdf`, supporting category filtering, direct video / large-WebM windowed playback, scene frame capture, independent audio toggle, and seamless hot-reload recovery.
- **Full-Window Wallpaper Transparency & Ripple Overlay**: Wallpapers shine through sidebars, titlebar (including native Windows `— ❐ ✕` controls), and the conversation pane, compositing cleanly beneath interactive matrix character ripples with tunable dim, conversation scrim, blur, and panel opacity sliders.

### 2. Verbatim Upstream Physics, Optics & WebGL2 Engines (`vendor/`)
- **2D & 3D Periodic Model Picker**: 2D flat periodic table and 3D WebGL2 PBR mechanical keyboard selector with OLED sub-display and switch audio feedback.
- **Starfield Reasoning Effort Slider & WebGL2 Crystal Bar**: 22-particle physics effort rail and Voronoi-faceted refracting crystal bar adapted for Orca's capsule effort dropdown.
- **Conversation Optics & Stream Choreography**: GPU Canvas prism rim lighting, liquid-glass refraction & pointer specular highlights, horizon breathing aura, character matrix ripples, velvet stream reveal, and FastDOM smooth caret.
- **Full-Width Pixel Mascots & Habitat Lighting**: Four-species pixel mascot stage (crab, whale, cat, dragon) spanning the full composer width all the way to the rightmost edge.
- **Physical Liquid Vial & Telemetry Strip**: WebGL2/Canvas shallow-water vial displaying context utilization, per-session KV cache hit rate, precision TPS / TTFT, and Compact advisor alerts.

### 3. Read-Only Telemetry, Multi-Pool Routing & Security Boundaries
- **Plan A Precision Stream Telemetry & Session-Isolated KV Cache**: Tracks accurate TTFT and TPS isolated per `conversationKey`, incrementally scanning local Antigravity / Codex / Claude (including Orca-managed `claude-profiles`) JSONL logs read-only without touching Orca's SQLite database.
- **Zero-Crosstalk Multi-Provider Pool Routing**: Supports Gemini (AGY), Claude (AGY shared pool), Codex, official **Claude Code Pro (`cc-pro`)**, and optional **Magpie multi-provider quota pools**.
- **Strict Non-Invasive & Privacy Guarantees**:
  - **Never modifies** any Orca binary or `app.asar` archive;
  - **Never stores, logs, injects into the renderer, or transmits** API keys, cookies, tokens, or proxy credentials to any third party;
  - Optional CC Pro quota checks are strictly **fail-closed** (only via explicit `http(s)` CONNECT or `socks5h://` proxy); local-only mode makes zero outbound calls by default;
  - Installation only appends `--remote-debugging-port=0` to local Orca shortcuts with full backup and lossless rollback on uninstall.

---

## Requirements

- **Orca Desktop App**: `>= 1.4.246` (Electron)
- **Node.js**: `>= 22.0.0` (zero external npm dependencies; pure native ESM)
- **Operating System**:
  - **Windows (Full Support)**: Automated shortcut patching, silent logon daemon startup script (`.vbs`), transparent native Windows caption overlay sync, local Wallpaper Engine integration, and lossless uninstaller.
  - **macOS / Linux**: Launch Orca manually with `--remote-debugging-port=0`, then run `npm run daemon` or `npm run inject` inside `orca-obsidian-prism/`.

---

## Quick Start

> [!IMPORTANT]
> **Read Before Installing — Plugin Marketplace vs. Full Optical Suite**
>
> | Installation Method | Included | Not Included |
> | :--- | :--- | :--- |
> | **Option 1: Full Optical UI & Motion Suite (Recommended — `npm run install:skin`)** | ✅ **Everything in the hero preview**: matrix character ripples, Shadow DOM Prism Dock, Wallpaper Studio, local Wallpaper Engine, transparent Windows caption controls, liquid glass, 2D/3D periodic model picker, starfield effort slider, physical liquid vial, full-width pixel mascots, and read-only telemetry | — |
> | **Option 2: Orca Plugin Directory / Git URL (Themes Only)** | ✅ 6 full 79-token UI themes, syntax highlighting, static subtle bottom aura, and 6 matching 16-color terminal themes | ❌ **Does NOT include** matrix ripples, Prism Dock, Wallpaper Studio, Wallpaper Engine, liquid glass, periodic picker, effort slider, or pixel mascots (Orca's `execution: "data"` plugin sandbox does not allow injecting WebGL2 / custom interactive DOM into the main chat window) |

### 1. Install the Full Optical UI, Wallpaper Studio & Motion Suite (Recommended — `orca-obsidian-prism/`)

To get the full **matrix character ripples, Shadow DOM Prism Dock, Wallpaper Studio, local Wallpaper Engine integration, transparent Windows caption controls, 2D/3D periodic picker, starfield effort slider, liquid glass, and pixel mascots** shown in the hero preview:

```bash
git clone https://github.com/ChibaRie/OrcaObsidianPrism.git
cd OrcaObsidianPrism/orca-obsidian-prism

# 1. Install (adds --remote-debugging-port=0 to Orca shortcuts, sets up silent startup, and starts daemon)
npm run install:skin

# Optional: skip Windows logon startup script
# node ./install.mjs --no-startup

# 2. Save work before restarting. If closing minimizes Orca to the tray, exit there and use the patched shortcut.
npm run restart:orca
```

Other scripts:

```bash
# One-shot injection without staying resident
npm run inject

# Run daemon in foreground (auto hot-reloads edits under src/)
npm run daemon

# Cleanly uninstall (stops daemon, tears down injected UI, removes startup script, restores shortcuts)
npm run uninstall:skin
```

### 2. (Optional / Themes Only) One-Click Install via Orca Plugins / Git URL

If you **only want the 6 static UI & 16-color terminal themes** (or want to pair them with the full CDP suite above):

1. Open Orca **Settings → Plugins** (`Ctrl + Shift + Y`).
2. Click **`+ Add Plugin`** in the top-right corner and switch to the **`Git URL`** tab (or search `Obsidian Prism for Orca` once indexed in the community directory).
3. Paste the pure theme repository URL below, click **Continue**, and enable **`Obsidian Prism for Orca · 主题包 (Themes Only)`**:

```text
https://github.com/ChibaRie/obsidian-prism-themes-orca
```

> Reminder: Installing from Orca Plugins alone **will not enable** matrix ripples, Prism Dock, Wallpaper Engine, or pixel mascots — run **Step 1 (`npm run install:skin`)** for the complete optical suite.

---

## Optional: Self-Hosted Remote Telemetry & Explicit CC Pro Proxy

By default, this suite operates in **local-only read-only mode** with zero outbound requests. Official **Claude Code Pro (`cc-pro`)** quota checks are strictly **fail-closed** and never connect directly without an explicit proxy.

To configure an optional self-hosted telemetry endpoint or explicit proxy, copy [`orca-obsidian-prism/local.config.example.json`](./orca-obsidian-prism/local.config.example.json) to `orca-obsidian-prism/local.config.json` (git-ignored along with `user-config.state.json`):

| Field (`local.config.json`) | Environment Variable | Description | Default |
| :--- | :--- | :--- | :--- |
| `telemetryEndpoint` | `ORCA_PRISM_TELEMETRY_URL` | Optional remote quota/session telemetry API (`?live=0` / `?live=1`, with optional Magpie pools) | `""` (disabled) |
| `cloudHealthUrl` | `ORCA_PRISM_CLOUD_HEALTH_URL` | Optional remote health endpoint (e.g. `/health`) | `""` (disabled) |
| `cloudLabel` | `ORCA_PRISM_CLOUD_LABEL` | Display label for the remote leg in connectivity tooltips | `"云端遥测"` |
| `ccProProxyUrl` | `ORCA_PRISM_CC_PRO_PROXY` | Optional explicit proxy for CC Pro OAuth quota checks (`http://`, `https://`, `socks5h://`; stripped from renderer) | `""` (direct disabled) |
| `cloudHostAliases` | `ORCA_PRISM_CLOUD_HOSTS` | Array or comma-separated aliases normalized to the primary cloud host | `[]` |
| `localHostAliases` | `ORCA_PRISM_LOCAL_HOSTS` | Array or comma-separated aliases normalized to the local host | `[]` |

---

## Testing & Upstream Synchronization

The zero-dependency test suites cover chat navigation, themes, wallpaper, effort controls, session telemetry, installation and the upstream `vendor/` hash lock:

```bash
cd orca-obsidian-prism
npm test
```

To audit or synchronize upstream updates from a local clone of `RMvdesi/obsidian-prism` against [`orca-obsidian-prism/upstream-lock.json`](./orca-obsidian-prism/upstream-lock.json):

```bash
node ./scripts/sync-upstream.mjs --check --upstream-dir <path-to-upstream-repo>
```

---

## License & Upstream Credits

- This repository as a whole is licensed under **GNU General Public License v3.0 only (`GPL-3.0-only`)**. See [`LICENSE`](./LICENSE) for the full text.
- Deep appreciation to:
  - **[Tisu769871669/orca-obsidian-prism](https://github.com/Tisu769871669/orca-obsidian-prism)** (`GPL-3.0-only`) — the direct baseline port that this repository builds upon and improves.
  - **[RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism)** (`GPL-3.0-only`) — original optical UI, motion, and WebGL2 engines by **RMvdesi** and contributors, plus the permissively licensed (MIT) upstream projects absorbed therein (`0DNANCY/agy-claude-style`, `ATtacK030130/antigrative-dashboard`, `LLYSH-HANNARI/antigravity-Codex-Claude-effort-slider`, `yiheng8023/antigravity-chinese`, `wp3171216237/dsh-TUI`, etc.).
  - **[XiGuaOhh/codex-prism](https://github.com/XiGuaOhh/codex-prism)** (`GPL-3.0-only`) — inspiration and adapted implementations for Wallpaper Studio, Windows Wallpaper Engine integration, liquid glass, and Shadow DOM Prism Dock.
  - **[stablyai/orca](https://github.com/stablyai/orca)** (`MIT`) — the extensible desktop agent environment this suite targets.
- All original copyright notices, `NOTICE` terms, and license texts are preserved verbatim in [`NOTICE`](./NOTICE) and [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md). Any redistribution or derivative work must remain open-source under **GPL-3.0-only** and comply with Sections 5 & 7.
