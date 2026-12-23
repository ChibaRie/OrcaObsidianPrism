<div align="center">

# Orca Obsidian Prism

### 黑曜棱镜 · Orca 社区增强版（壁纸画廊 · Wallpaper Engine · Prism Dock · 光学动效套件）

**简体中文** | [English](./README_EN.md)

[![License: GPL-3.0-only](https://img.shields.io/badge/License-GPL--3.0--only-blue.svg)](./LICENSE)
[![Based on: Tisu769871669/orca-obsidian-prism](https://img.shields.io/badge/Based%20on-Tisu769871669%2Forca--obsidian--prism-f59e0b.svg)](https://github.com/Tisu769871669/orca-obsidian-prism)
[![Upstream: RMvdesi/obsidian-prism](https://img.shields.io/badge/Upstream-RMvdesi%2Fobsidian--prism-8b5cf6.svg)](https://github.com/RMvdesi/obsidian-prism)
[![Inspired by: XiGuaOhh/codex-prism](https://img.shields.io/badge/Inspired%20by-XiGuaOhh%2Fcodex--prism-ec4899.svg)](https://github.com/XiGuaOhh/codex-prism)
[![Target: stablyai/orca](https://img.shields.io/badge/Target-stablyai%2Forca%20(MIT)-0ea5e9.svg)](https://github.com/stablyai/orca)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.0.0-22c55e.svg)](https://nodejs.org/)

<br />

![Orca Obsidian Prism Hero Showcase](./docs/images/hero-showcase.png)

*内置 `Prism-Spectrum` 动态极光壁纸 × 矩阵字符波纹叠加 × Windows 标题栏原生按钮透明 × 液态玻璃输入框 × Shadow DOM Prism Dock*

</div>

---

> **项目来源与非背书声明（Origin, Attribution & Non-Endorsement）**
>
> 本仓库（`ChibaRie/OrcaObsidianPrism`）是基于 **[Tisu769871669/orca-obsidian-prism](https://github.com/Tisu769871669/orca-obsidian-prism)**（`v2.7.1`，将 **[Obsidian Prism (`RMvdesi/obsidian-prism`)](https://github.com/RMvdesi/obsidian-prism)** 移植到 **[Orca (`stablyai/orca`)](https://github.com/stablyai/orca)** 的初版非官方社区套件）持续改进与功能扩展的**独立维护增强版**，并借鉴移植了 **[XiGuaOhh/codex-prism](https://github.com/XiGuaOhh/codex-prism)** 的壁纸画廊、Windows Wallpaper Engine 与 Prism Dock 交互设计，整体严格遵循 **GNU General Public License v3.0 only (`GPL-3.0-only`)** 开源发布。
>
> 本项目与 **Tisu769871669/orca-obsidian-prism**、**RMvdesi/obsidian-prism**、**XiGuaOhh/codex-prism** 及 **Stably AI / Orca** 官方均无隶属、授权或背书关系。所有 `vendor/` 核心光学、物理与 WebGL2 渲染引擎均逐字节保留上游原文件及版权声明（详见 [`NOTICE`](./NOTICE) 与 [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)）。

---

## 视觉展示

### 1. Shadow DOM Prism Dock 控制台（外观 · 壁纸画廊 · Wallpaper Engine）

| 外观与光学材质（配色 / 沉浸标题栏 / 智能取色 / 液态玻璃） | 壁纸画廊与本机 Wallpaper Engine（极光视频 / 6 套风景 / 光学调节） |
| :---: | :---: |
| <img src="./docs/images/dock-appearance.png" alt="Prism Dock 外观面板" width="380" /> | <img src="./docs/images/dock-wallpaper.png" alt="Prism Dock 壁纸面板" width="380" /> |

### 2. 6 套离线程序化风景壁纸（零外部依赖 · 本地 Canvas 实时渲染）

![6 套离线程序化风景壁纸](./docs/images/scenes-showcase.png)

### 3. 黑曜棱镜主题体系（6 套 UI 主题 × 16 色终端主题）

| 深空黑曜（Obsidian Dark） | 暖炭玄岩（Warm Charcoal） | 浅色光学（Daylight / Alabaster） |
| :---: | :---: | :---: |
| ![Obsidian Dark](./obsidian-prism-themes/images/prism-aura-obsidian.png) | ![Warm Charcoal](./obsidian-prism-themes/images/prism-aura-warm.png) | ![Daylight Crystal](./obsidian-prism-themes/images/prism-aura-light.png) |

---

## 相较于 `Tisu769871669/orca-obsidian-prism` 的核心改进

本仓库在完整保留 [`Tisu769871669/orca-obsidian-prism`](https://github.com/Tisu769871669/orca-obsidian-prism)（`v2.7.1`）全部光学引擎、周期表、推理滑块、遥测与桌宠能力的基础上，重点做了如下架构与体验升级：

| 维度 | `Tisu769871669/orca-obsidian-prism` (`v2.7.1`) | `ChibaRie/OrcaObsidianPrism`（本仓库） |
| :--- | :--- | :--- |
| **控制面板** | 标题栏轻量悬浮弹窗 | **Shadow DOM Prism Dock** 五分区抽屉（外观 / 壁纸 / 动效 / 伙伴 / 系统），支持图钉固定与工作区自适应避让 |
| **壁纸与取色** | 无内置壁纸系统 | **壁纸画廊**：内置 `Prism-Spectrum` 动态视频、6 套离线程序化风景、本地图片/视频导入（最多 16 项、缩略图、收藏、最近记录）与 4 阶可读强调色自动取色 |
| **Wallpaper Engine** | 无 | **Windows 原生集成**：自动扫描本机 Steam 创意工坊（`431960`）与 `projects/myprojects`，支持视频 / 大体积 WebM 流式窗口播放、场景帧采集、独立音轨开关与热重载自动续播 |
| **对话区壁纸与字符波纹** | 仅纯色底 + 字符波纹 | **壁纸穿透 + 矩阵字符波纹叠层**：穿透 Orca 工作区壳层 `::before` 实色底，透明波纹画布与壁纸柔和叠加并动态融合壁纸主色 |
| **Windows 顶栏按钮区** | 右上角 `— ❐ ✕` 为不透明实色块 | 通过 Orca 原生 `syncWindowChrome` 与顶栏标签条透明适配，让 `— ❐ ✕` 按钮区域无缝透出壁纸 |
| **沉浸视觉与节能** | 基础玻璃与动效档位 | 新增沉浸式标题栏（通透 / 磨砂 / 沉浸）、Composer 液态玻璃折射、气泡材质（棱镜 / 柔雾 / 经典）、自定义界面/代码字体与智能节能（失焦/滚动/输入优先降级） |
| **布局与交互修复** | 标题栏 `Prism` 胶囊可能与右侧按钮重叠；桌宠停靠输入框宽上限 `740px` | 胶囊按实测锚点动态避让右侧按钮；桌宠舞台取消 `740px` 截断，与输入框 `1:1` 等宽直达最右侧边界 |

---

## 零侵入架构与画面叠层

本项目**不修改 Orca 任何二进制或 `app.asar`**，完全通过本地 Chrome DevTools Protocol（CDP）守护进程与样式/脚本热注入工作，关闭总开关或卸载即可 100% 原样还原：

```mermaid
flowchart LR
  subgraph Host["Node.js 后台守护进程 (零外部依赖)"]
    D["daemon.mjs<br/>CDP 热注入 · 配置持久化"]
    W["wallpaper-store.mjs<br/>本地壁纸库 · 匿名 Blob 零拷贝"]
    WE["wallpaper-engine/<br/>Steam 创意工坊发现 · 视频/场景帧流"]
    T["只读遥测与配额路由<br/>JSONL 增量扫描 · Fail-Closed 代理"]
  end

  subgraph Renderer["Orca 渲染进程叠层 (由底至顶)"]
    L0["Layer 0 · z-index: -2<br/>#orca-prism-wallpaper-layer<br/>Prism-Spectrum / 风景 / 本地媒体 / WE"]
    L1["Layer 1 · 对话画布薄幕<br/>.native-chat-appearance<br/>可控半透遮罩 (--op-wp-conv-overlay)"]
    L2["Layer 2 · z-index: -1<br/>#orca-prism-matrix-ripple-layer<br/>透明 WebGL2/2D 矩阵字符波纹叠加"]
    L3["Layer 3 · 聊天正文与控件<br/>毛玻璃气泡 · 液态玻璃输入框 · 全宽宠物舞台"]
    L4["Layer 4 · 顶层与原生壳层<br/>Shadow DOM Prism Dock · 透明 titleBarOverlay (— ❐ ✕)"]
  end

  D -->|CDP Runtime / DOM| L0
  W -->|DOM.setFileInputFiles| L0
  WE -->|视频直通 / 场景帧流| L0
  D -->|配置与热更新| L4
  T -->|只读快照| L3
  L0 --> L1 --> L2 --> L3 --> L4
```

---

## 项目组成

本仓库包含两个相互配合、可独立或联合使用的组件：

| 目录 | 定位 | 核心能力 |
| :--- | :--- | :--- |
| [`orca-obsidian-prism/`](./orca-obsidian-prism) | **零侵入 CDP 光学皮肤与动效守护套件** | 通过本地 CDP 为 Orca 注入壁纸系统、Wallpaper Engine、Prism Dock、6 套光学表面、周期表、推理滑块、矩阵波纹、物理试管、像素桌宠与只读遥测，支持一键总开关与 100% 无损卸载。 |
| [`obsidian-prism-themes/`](./obsidian-prism-themes) | **Orca 原生主题插件套件（Manifest v2）** | 基于上游色彩令牌适配的 6 套全量 79-Token UI 主题与 16 色终端主题（深空黑曜 / 暖炭玄岩 / 钛晶深蓝 / 白昼冷晶 / 暖白画册 / 星云钛白）。 |

---

## 核心特性一览

### 1. Prism Dock、壁纸画廊与 Wallpaper Engine
- **Shadow DOM Prism Dock**：点击标题栏 `Prism` 胶囊呼出，内置**外观 / 壁纸 / 动效 / 伙伴 / 系统**五分区，支持一键总开关、图钉固定与恢复默认外观；所有偏好持久化至 git-ignored 的 `orca-obsidian-prism/user-config.state.json`，模板 [`config.json`](./orca-obsidian-prism/config.json) 保持只读零污染。
- **壁纸画廊与智能取色**：内置 `Prism-Spectrum`（12 秒极光流光视频）与 6 套离线程序化风景；支持导入本地图片（≤25MB）与视频（≤50MB），最多保存 16 项并自动缓存缩略图；开启「壁纸智能取色」后自动从当前画面提取 4 阶高可读强调色联动界面与波纹。
- **Windows Wallpaper Engine 集成**：自动从 Steam 注册表与 `libraryfolders.vdf` 发现本机创意工坊（`431960`）与 `projects/myprojects`，支持按**全部 / 场景 / 视频 / 本地 / 网页**筛选、原视频/大文件 WebM 窗口播放、动态场景帧采集与独立音轨开关。
- **全界面穿透与波纹叠加**：壁纸透出侧边栏、标题栏（含 Windows 原生 `— ❐ ✕` 按钮区域）与对话画布，并与矩阵字符波纹自然叠层；可通过「底色遮罩 / 对话遮罩 / 景深模糊 / 面板浓度」精细调节阅读对比度。

### 2. 完整复用上游物理、光学与 WebGL2 渲染引擎（`vendor/` 零改动锁基线）
- **2D / 3D 元素周期表模型选择器**：支持 2D 扁平周期表与 3D WebGL2 PBR 机械键盘视图、OLED 副屏及机械轴音效。
- **星空粒子推理强度滑块 & WebGL2 切面水晶条**：22 颗星尘粒子物理轨道与 Voronoi 切面折射渲染，兼容 Orca 新版模型下拉胶囊推理滑块。
- **对话光学氛围与流式编排**：输入框 GPU Canvas 棱镜流光边框、液态玻璃折射与指针高光、地平线呼吸光晕、矩阵字符波纹、丝绒流式文字羽化与 FastDOM 丝滑光标。
- **全宽像素桌宠与栖息地生态**：四物种像素桌宠（螃蟹 / 虎鲸 / 小猫 / 小龙）与多款栖息地灯光道具，停靠输入框顶部时与输入框等宽，自由行走与拖拽直达最右侧边缘。
- **实体液体物理试管 & 紧凑遥测条**：WebGL2/Canvas 浅水物理液面渲染，展示上下文占用、会话级 KV 缓存命中率、流式速率（TPS / TTFT）与 Compact 压缩建议。

### 3. 只读遥测、多池路由与隐私安全底线
- **Plan A 协议流速率引擎 & 会话级 KV 隔离**：精准追踪首字延迟（TTFT）与吞吐速率（TPS），按 `conversationKey` 严格隔离不同会话，只读增量解析本地 Antigravity / Codex / Claude（含 Orca 托管 `claude-profiles`）JSONL 日志，绝不锁住 Orca SQLite。
- **多渠道配额池防串池路由**：支持 Gemini（AGY）、Claude（AGY 共享池）、Codex、官方 **Claude Code Pro（`cc-pro`）** 以及可选 **Magpie 多服务商配额池**。
- **严格零侵入与隐私边界**：
  - **绝不修改** Orca 任何可执行二进制或 `app.asar`；
  - **绝不存储、打印、注入渲染进程或向第三方外传**任何 API Key、Cookie、账号 Token 或代理凭据；
  - CC Pro 查额严格 **Fail-Closed**：仅在用户显式配置代理时经 `http(s)` CONNECT / `socks5h://` 隧道只读请求官方接口，默认纯本地零外联；
  - 安装仅向本地 Orca 快捷方式追加 `--remote-debugging-port=0` 并备份原始参数，卸载时 100% 原样还原。

---

## 环境要求

- **Orca 桌面客户端**：`>= 1.4.246`（Electron）
- **Node.js**：`>= 22.0.0`（零第三方 npm 依赖，纯 Node.js 原生 ESM）
- **操作系统**：
  - **Windows（推荐 / 完整支持）**：支持快捷方式自动修补、静默守护开机自启（`.vbs`）、原生标题栏按钮透明同步、本地 Wallpaper Engine 集成与无损卸载。
  - **macOS / Linux**：手动以 `--remote-debugging-port=0` 启动 Orca 后，运行 `npm run daemon` 或 `npm run inject` 即可使用核心皮肤、壁纸画廊与动效能力。

---

## 快速开始

> [!IMPORTANT]
> **安装前必读：两种安装方式的效果区别（受 Orca 原生插件沙盒限制）**
>
> | 安装方式 | 包含内容 | 不包含内容 |
> | :--- | :--- | :--- |
> | **方式一：完整光学皮肤与动效套件（推荐，运行 `npm run install:skin`）** | ✅ **顶部 Hero 图的全部完整效果**：矩阵字符波纹叠加、Prism Dock 侧栏、壁纸画廊、本机 Wallpaper Engine、Windows 顶栏透明、液态玻璃、2D/3D 元素周期表、星空推理滑块、物理试管、全宽像素桌宠与只读遥测 | — |
> | **方式二：仅在 Orca 插件市场 / Git URL 一键安装（纯主题包）** | ✅ 6 套 79-Token UI 配色、代码语法高亮、底部静态光学底纹、16 色终端主题 | ❌ **不含**矩阵字符波纹、Prism Dock、壁纸画廊、Wallpaper Engine、液态玻璃、周期表、推理滑块与像素桌宠（Orca 原生 `execution: "data"` 插件沙盒不允许向主窗口注入 WebGL2 / 自定义交互 DOM） |

### 一、安装完整光学皮肤、壁纸画廊与动效守护套件（推荐，`orca-obsidian-prism/`）

想要体验顶部预览图里的 **矩阵字符波纹、Shadow DOM Prism Dock、壁纸画廊、本机 Wallpaper Engine、Windows 顶栏按钮透明、2D/3D 元素周期表、星空推理滑块、液态玻璃与像素桌宠**，请克隆仓库并运行一键安装脚本：

```bash
git clone https://github.com/ChibaRie/OrcaObsidianPrism.git
cd OrcaObsidianPrism/orca-obsidian-prism

# 1. 一键安装（为本机 Orca 快捷方式配置 --remote-debugging-port=0、配置开机静默守护并启动后台守护进程）
npm run install:skin

# （可选）如果不希望写入开机自启脚本，可传入 --no-startup：
# node ./install.mjs --no-startup

# 2. 重启 Orca 使本地调试端口生效（也可手动关闭 Orca 后从桌面/任务栏快捷方式重新打开）
npm run restart:orca
```

常用运维命令：

```bash
# 单次手动注入（不驻留守护进程）
npm run inject

# 前台/手动运行守护进程（修改 src/ 下样式或脚本会自动热重载）
npm run daemon

# 一键彻底卸载（停止守护进程、清理窗口注入、删除自启脚本并 100% 还原快捷方式原始参数）
npm run uninstall:skin
```

### 二、（可选 / 仅配色）在 Orca 内通过插件市场或 Git URL 安装静态主题包

如果你**只需要 6 套配色、语法高亮、静态底纹与 16 色终端主题**（或想与上面的完整守护套件搭配使用）：

1. 打开 Orca **设置 → 插件**（快捷键 `Ctrl + Shift + Y`）。
2. 点击右上角 **`+ 添加插件`**，在弹窗中切换到 **`Git URL`** 标签页（社区目录收录后也可直接搜索 `Obsidian Prism for Orca`）。
3. 粘贴纯主题包仓库地址并点击 **继续**，随后启用 **`Obsidian Prism for Orca · 主题包 (Themes Only)`** 即可：

```text
https://github.com/ChibaRie/obsidian-prism-themes-orca
```

> 再次提醒：仅通过插件页安装**不会启用**矩阵字符波纹、Prism Dock、Wallpaper Engine 与桌宠；如需完整动效，请完成上面的 **第一步 `npm run install:skin`**。

---

## 常见问题（FAQ）

<details>
<summary><strong>1. 安装后看不到右上角 Prism 胶囊或壁纸？</strong></summary>

请确认已通过 `npm run restart:orca`（或已修补的桌面/任务栏快捷方式）重启 Orca，使 `--remote-debugging-port=0` 生效；同时确认 `node ./src/daemon.mjs` 守护进程正在运行。
</details>

<details>
<summary><strong>2. 如何连接本机 Wallpaper Engine 壁纸库？</strong></summary>

打开右上角 **Prism Dock → 壁纸**，点击「**扫描本机 Wallpaper Engine**」即可自动从 Steam 目录发现创意工坊（`431960`）与本地项目。视频类壁纸直接零拷贝播放；场景类壁纸需本机 Wallpaper Engine 正在运行以便采集实时帧。
</details>

<details>
<summary><strong>3. 壁纸太亮导致文字阅读费力怎么调？</strong></summary>

在 **Prism Dock → 壁纸 → 光学调节** 中按需提高「**底色遮罩**」或「**对话遮罩**」，或适度增加「**景深模糊**」；若想强化沉浸感，可在 **外观 → 沉浸式标题栏** 中切换「通透 / 磨砂 / 沉浸」。
</details>

---

## 可选：自建远端遥测与 CC Pro 显式代理

开源版本默认以**纯本地只读统计模式**运行，不向任何私有云端发请求；官方 **Claude Code Pro（`cc-pro`）** 只读配额严格遵循 Fail-Closed 原则，无显式代理时绝不直连外网。

如需接入自建兼容遥测服务或为本地 CC Pro 查额指定代理，可在 [`orca-obsidian-prism/`](./orca-obsidian-prism) 目录下复制模板文件（`local.config.json` 与 `user-config.state.json` 均已被 `.gitignore` 忽略）：

```bash
cp ./orca-obsidian-prism/local.config.example.json ./orca-obsidian-prism/local.config.json
```

| 配置字段 | 对应环境变量 | 说明 | 默认值 |
| :--- | :--- | :--- | :--- |
| `telemetryEndpoint` | `ORCA_PRISM_TELEMETRY_URL` | 可选远端配额与会话遥测 API（支持 `?live=0` / `?live=1` 及可选 Magpie 多池） | `""`（禁用） |
| `cloudHealthUrl` | `ORCA_PRISM_CLOUD_HEALTH_URL` | 可选远端云节点健康检查端点（如 `/health`） | `""`（禁用） |
| `cloudLabel` | `ORCA_PRISM_CLOUD_LABEL` | 连接状态提示中显示的云节点名称 | `"云端遥测"` |
| `ccProProxyUrl` | `ORCA_PRISM_CC_PRO_PROXY` | 可选 CC Pro OAuth 查额显式代理（支持 `http://`、`https://`、`socks5h://`；绝不注入渲染进程） | `""`（禁用直连） |
| `cloudHostAliases` | `ORCA_PRISM_CLOUD_HOSTS` | 逗号分隔或数组：视为同一主云端宿主的别名列表 | `[]` |
| `localHostAliases` | `ORCA_PRISM_LOCAL_HOSTS` | 逗号分隔或数组：视为本机宿主的别名列表 | `[]` |

---

## 测试与上游同步机制

项目内置 **17 套、140 项零外部依赖单元测试**（覆盖配额解析、CC Pro 显式代理与静态隐私脱敏红线、多池防串池路由、遥测视图模型、新版推理滑块桥接、会话级 KV 防串台与 Plan A 审计、快捷方式无损往返、Compact 顾问、壁纸画廊与波纹叠加契约、Wallpaper Engine、Prism Dock、原生标题栏透明契约与上游 `vendor/` 哈希锁校验）：

```bash
cd orca-obsidian-prism
npm test
```

上游同步与契约门禁脚本位于 [`orca-obsidian-prism/scripts/sync-upstream.mjs`](./orca-obsidian-prism/scripts/sync-upstream.mjs)，配合 [`orca-obsidian-prism/upstream-lock.json`](./orca-obsidian-prism/upstream-lock.json) 锁定上游 `RMvdesi/obsidian-prism` 全部 27 个 `vendor/` 模块与法律声明：

```bash
node ./scripts/sync-upstream.mjs --check --upstream-dir <上游本地目录>
```

---

## 仓库目录结构

```text
.
├── LICENSE                          # GNU GPL v3.0 完整许可文本
├── NOTICE                           # 本项目修改说明与上游完整 NOTICE 原文
├── THIRD_PARTY_NOTICES.md           # 第三方开源组件与上游归属声明全文
├── README.md                        # 中文说明文档
├── README_EN.md                     # 英文说明文档
├── orca-plugin.json                 # 根目录 Orca 插件清单（支持插件页 Git URL 一键安装）
├── docs/images/                     # 零隐私 README 视觉预览图
├── obsidian-prism-themes/           # Orca 原生 6 套 UI 主题与 16 色终端主题插件
│   ├── orca-plugin.json
│   ├── themes/
│   ├── terminal/
│   └── images/
└── orca-obsidian-prism/             # Orca 零侵入 CDP 光学皮肤与动效守护套件
    ├── install.mjs                  # 一键安装（快捷方式与开机静默守护）
    ├── uninstall.mjs                # 一键无损卸载与还原
    ├── restart-orca.mjs             # 以 CDP 参数优雅重启 Orca
    ├── local.config.example.json    # 可选远端遥测配置模板
    ├── upstream-lock.json           # 上游 vendor 模块哈希锁文件
    ├── assets/spectrum/             # 内置 Prism-Spectrum 动态视频壁纸与封面
    ├── scripts/sync-upstream.mjs    # 上游差异分级与自动门禁同步工具
    ├── src/                         # Orca 适配层、CDP 客户端、壁纸/WE 引擎、Prism Dock 与光学桥接
    ├── tests/                       # 17 套单元测试与端到端校验脚本
    └── vendor/                      # 上游 RMvdesi/obsidian-prism 原始渲染与物理引擎（零改动）
```

---

## 开源许可与上游致谢

- 本项目整体严格遵循 **GNU General Public License v3.0 only (`GPL-3.0-only`)** 开源发布，完整协议文本见 [`LICENSE`](./LICENSE)。
- 衷心感谢以下开源基线与社区项目：
  - **[Tisu769871669/orca-obsidian-prism](https://github.com/Tisu769871669/orca-obsidian-prism)**（`GPL-3.0-only`）：本仓库的直接改进基线，构建了零侵入 Orca CDP 注入架构、Plan A 遥测、多池路由与完整上游桥接。
  - **[RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism)**（`GPL-3.0-only`）：原作者 **RMvdesi** 及社区贡献者打造了卓越的光学、物理与 WebGL2 渲染引擎，以及其吸收的 MIT 上游社区项目（`0DNANCY/agy-claude-style`、`ATtacK030130/antigrative-dashboard`、`LLYSH-HANNARI/antigravity-Codex-Claude-effort-slider`、`yiheng8023/antigravity-chinese`、`wp3171216237/dsh-TUI` 等）。
  - **[XiGuaOhh/codex-prism](https://github.com/XiGuaOhh/codex-prism)**（`GPL-3.0-only`）：提供了壁纸画廊、Windows Wallpaper Engine 集成、液态玻璃与 Shadow DOM Prism Dock 的优秀设计与实现参考。
  - **[stablyai/orca](https://github.com/stablyai/orca)**（`MIT`）：提供开放的 Agent 桌面开发环境。
- 全部原始版权声明与许可全文均完整保留在 [`NOTICE`](./NOTICE) 与 [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)。任何二次分发或衍生开发须同样遵守 **GPL-3.0-only** 及其第 5、7 条要求。
