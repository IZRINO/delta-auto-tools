<div align="center">
  <img alt="三角洲行动工具" src="public/logo.png" width="76" />

  <h1>三角洲行动工具</h1>

  <p>面向 Windows 的《三角洲行动》本地桌面工具箱（Delta Auto Tools），基于 Tauri 2、Rust 与 React 构建。<br />纯本地运行、无服务端、不保存 QQ 密码，集成多账号特勤处自动调度与局内实时辅助。</p>

  <p>
    <a href="https://github.com/IZRINO/delta-auto-tools/releases"><img alt="Release" src="https://img.shields.io/github/v/release/IZRINO/delta-auto-tools?include_prereleases&style=flat-square&color=2f7cf6" /></a>
    <a href="https://github.com/IZRINO/delta-auto-tools/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/IZRINO/delta-auto-tools/actions/workflows/ci.yml/badge.svg" /></a>
    <img alt="Platform" src="https://img.shields.io/badge/platform-Windows%20x64-181b20?style=flat-square" />
    <img alt="Tauri" src="https://img.shields.io/badge/tauri-2.11.5-181b20?style=flat-square" />
    <a href="LICENSE"><img alt="License: GPL-2.0-or-later" src="https://img.shields.io/badge/license-GPL--2.0--or--later-22b573?style=flat-square" /></a>
  </p>

  <p>
    <a href="https://github.com/IZRINO/delta-auto-tools/releases/latest">下载安装包</a> ·
    <a href="#核心特性">核心特性</a> ·
    <a href="#功能模块">功能模块</a> ·
    <a href="#架构概览">架构概览</a> ·
    <a href="#快速开始">快速开始</a> ·
    <a href="#特勤处使用">特勤处使用</a> ·
    <a href="#文档导航">文档导航</a> ·
    <a href="#赞助作者">赞助作者</a>
  </p>
</div>

> [!NOTE]
> 当前正式版本为 `v1.1.0`，新增「实用小工具」（自动全自动、爆破下包进度）、摩斯与指纹独立总开关、特勤处限时商品复位与交易行制作让位，并修复多配置切换时的自动保存竞态问题；完整变更与验证记录见 [v1.1.0 更新说明](docs/releases/v1.1.0.md)。应用需在 Windows x64 下以管理员权限运行（启动时一次 UAC）。

## 为什么做三角洲行动工具

多账号日常与局内反复手工操作很容易消耗精力：一方面要在多个 QQ 之间切号收取制作台、兑换子弹、巡检限时商品和购买交易行；另一方面局内解谜、计时、计数与连发往往依赖零散脚本，界面割裂，部分外部工具甚至要求托管账号凭据。

这个项目将这两类重复劳动收敛进同一个克制、可审查的本地桌面应用，围绕三条硬约束展开：

1. **纯本地运行与零凭据留存** — 没有账号体系，也没有服务端；所有配置与快照均以 JSON 文件保存在本机（`%APPDATA%\org.izrino.delta-auto-tools`）。工具不保存、不输入 QQ 密码，切号依赖 WeGame「记住密码」列表的本地 OCR 与剪贴板读取。
2. **默认停在安全侧与可复盘调度** — 应用启动后特勤处默认保持暂停，须点击「继续」并通过前置检查后才接管调度。失败精确定位到具体制作台或子弹目标而不误伤整号，系统失败与紧急停止保留游戏现场供人工检查。
3. **低干扰叠加窗与最小权限分区** — 局内透明窗口无边框、置顶、点击穿透，不抢占游戏输入焦点。Tauri 能力按主窗口、本地叠加窗、远程攻略页与隐藏利润查询 WebView 严格隔离（远程 WebView 零 IPC 权限），全局总开关可一键停用全部热键与自动化。

## 核心特性

- **特勤处多账号闭环**：按序轮换多个 WeGame QQ 账号，覆盖登录、进游戏导航、四制作台（技术中心 / 工作台 / 制药台 / 防具台）收取重做、每日子弹兑换、限时商品检查（A → D 复位）与交易行购买；交易行排在全局最后执行，且购买期间如遇新到期制作会自动让位。
- **可选联网利润筛选**：每日子弹兑换支持联网查询利润（主源 KKRB，仅主源整体失败时回退至 Moligod 无 IPC 隐藏 WebView），达标目标立即兑换，不达标当日轮空。
- **局内识别与解谜辅助**：摩斯密码支持三区域二值化与连通域解码并自动输入；指纹密码内置 9 人档案纹路，名条通过 OCR 认人（失败回退图库匹配）后按 `1→N` 自动点击候选格；识别触发支持快捷键、参考图模板匹配与多区域识色，命中后依次执行音频、按键或点击。
- **实用小工具（`v1.1.0` 新增）**：内置「自动全自动」（切枪后识别全自动图标并动态切换模拟连发，默认 `F6` 强制切换）与「爆破下包进度」（识别“已安装”提示或识色命中炸弹计时区触发透明倒计时进度条与末段预警）。
- **原生 Win32 息屏遮罩**：独立线程渲染纯视觉遮罩，只挡画面不拦截键鼠与 `Alt+Tab`；开启后截屏自动由 `xcap` GDI 切换为 Windows Graphics Capture（WGC）配合 `WDA_EXCLUDEFROMCAPTURE` 透视下方画面，后台识别照常运行。
- **双视觉壳层与主题**：支持在「夜航黑标」（默认，底栏 dock）与「战地控制台」（左侧 Index Rail，内置黑红、暗橄榄琥珀、浅蓝红调三套主题及自定义 token 覆盖）之间切换。
- **多配置快照与防串写**：支持多套 Profile 快照的新建、切换、复制、删除与单配置导入导出（覆盖摩斯、计时器、计数器、连发器、识别触发、特勤处与实用小工具）；保存采用 400ms 防抖、原子写盘、配置身份绑定与 `settingsRevision` 校验，防止切换时旧请求串写。

## 功能模块

| 模块 | 导航分组 | 窗口 / 触发形式 | 核心能力 | 详细文档 |
| --- | --- | --- | --- | --- |
| **特勤处** | 三角洲 | 自动调度 + 校准 / 运行提示窗 | 多 QQ 轮换登录、四制作台批处理、每日子弹兑换、联网利润筛选、限时商品检查、交易行购买、24 小时任务时间轴与单项人工校正 | [使用教程](docs/特勤处使用教程.md) · [模块说明](droid-wiki/features/special-ops.md) |
| **摩斯密码** | 三角洲 | 全局热键 + 区域框选叠加窗 | 截取 3 个报码区域，二值化轮廓解码为 `0–9` 并自动输入，支持独立总开关与附加点击 / 按键动作 | [模块说明](droid-wiki/features/morse.md) |
| **指纹密码** | 三角洲 | 全局热键 + 区域框选叠加窗 | 框选名条与九宫格，名条 OCR 认人（失败回退图库匹配），按 `A/B/C` 档位 NCC 匹配内置 9 人档案指纹并按序点击；支持独立总开关 | [模块说明](droid-wiki/features/fingerprint.md) |
| **实用小工具** | 三角洲 | 独立总开关 + 透明悬浮窗 | 「自动全自动」按切枪图标识别切换模拟连发（`F6` 强制切换）；「爆破下包进度」识图 / 识色触发倒计时进度条与预警 | [v1.1.0 说明](docs/releases/v1.1.0.md#新增实用小工具) |
| **计时器** | 局内辅助 | 全局热键 + 透明显示 / 定位窗 | 多分组倒计时卡片，`250ms` tick 循环，点击穿透透明读数 | [模块说明](droid-wiki/features/timer.md) |
| **计数器** | 局内辅助 | 全局热键 + 透明显示 / 定位窗 | 多分组计数卡片，运行态独立持久化至 `counter_state.json`，点击穿透透明读数 | [模块说明](droid-wiki/features/counter.md) |
| **连发器** | 局内辅助 | 按住触发（单键 / 组合键）+ 透明窗 | 每会话独立 OS worker 线程，支持间隔、按住抖动、启动抖动、最小间距、奇数补齐开关与屏蔽触发键本身 | [模块说明](droid-wiki/features/rapidfire.md) |
| **识别触发** | 工作台 | 快捷键 / 区域识图 / 多区域识色 | 触发源与效果解耦，命中后按序执行音频播放、按键模拟或点击；截屏与 NCC 匹配经全局 `Semaphore(2)` 限流 | [模块说明](droid-wiki/features/recognition.md) |
| **息屏** | 工作台 | 独立线程 Win32 原生遮罩 | 遮挡屏幕画面但透传键鼠与 `Alt+Tab`，配合 WGC 透视截屏维持后台识别 | [架构说明](droid-wiki/overview/architecture.md) |
| **攻略网站** | 工作台 | 内嵌远程 WebView | 主窗口内浏览与管理常用攻略站，无需另开浏览器；远程内容零 IPC 权限 | [模块说明](droid-wiki/features/strategy.md) |
| **收藏夹** | 收藏 | 主窗口聚合视图 | 汇总置顶的计时器、计数器与连发器卡片，点击直达对应页面并高亮定位 | [功能索引](droid-wiki/features/index.md) |

> 热键冲突策略区分 `AllowHold`（摩斯 / 指纹 / 计时器 / 计数器普通 scope 可与连发器 / 识别触发 hold scope 同键共存）与 `Strict`（特勤处紧急停止等独占键）。`v1.1.0` 起摩斯、指纹与实用小工具均具备独立总开关，并统一受应用全局总开关控制。

## 架构概览

应用采用 Tauri 2 桌面架构：React 19 + TypeScript + Tailwind CSS v4 + daisyUI 5 前端（保留 Radix UI headless 交互行为）通过 `invoke` 命令与 `{tool}://{event}` 事件同 Rust 后端通信；所有业务状态、热键钩子、截屏识别、输入模拟与 JSON 持久化均在 Rust 侧统一管理。

```mermaid
flowchart TB
  subgraph Frontend["前端界面（React 19 · TypeScript · daisyUI 5）"]
    SHELL["主窗口壳层<br/>BlackmarkShell / ConsoleShell"]
    PAGES["功能页与设置<br/>useBootstrapForm · LatestSaveQueue"]
    OVL["透明叠加窗 (?mode=...)<br/>显示 · 定位 · 框选 · 校准"]
    REMOTE["远程 WebView（零 IPC 权限）<br/>攻略站 · Moligod 备用利润源"]
    SHELL --> PAGES
    SHELL -.->|"攻略页内嵌"| REMOTE
  end

  subgraph Backend["Rust 后端（Tauri 2 · 管理员权限）"]
    IPC["Tauri IPC & 权限分区<br/>default · overlays · strategy · special-ops-profit"]
    BASE["ToolBase / SyncTool 基座<br/>GlobalState · 生命周期注册表"]
    HK["HotkeyManager (willhook)<br/>AllowHold / Strict 冲突策略"]
    MODS["业务模块<br/>特勤处 · 局内辅助 · 实用小工具"]
    CFG["SettingsCoordinator & Profile<br/>原子写盘 · settingsRevision 校验"]
    IPC --> MODS
    MODS --> BASE
    HK -->|"全局热键回调"| MODS
    MODS --> CFG
  end

  subgraph Native["Windows 原生能力与本机存储"]
    CAP["截屏与 OCR<br/>xcap GDI · WGC · Windows.Media.Ocr"]
    INP["输入与音频<br/>enigo · WH_KEYBOARD_LL · rodio"]
    COVER["Win32 息屏遮罩<br/>WDA_EXCLUDEFROMCAPTURE"]
    FS["本机文件<br/>JSON 配置 · 快照 · 按天日志"]
  end

  PAGES <-->|"invoke / {tool}://{event}"| IPC
  OVL <-->|"事件订阅与坐标提交"| IPC
  MODS -.->|"备用利润查询（零 IPC）"| REMOTE
  MODS --> CAP
  MODS --> INP
  MODS --> COVER
  CFG --> FS
```

### 目录与模块结构

| 路径 | 职责 |
| --- | --- |
| `src/` | React 19 前端：`App.tsx` 无路由切页、`BlackmarkShell` / `ConsoleShell` 双壳层、共享 hooks（`useBootstrapForm`、`useAutosave`、`useHotkeyRecorder`）与 `daisyUI` 组件 |
| `src-tauri/capabilities/` | 四份最小权限声明：`default.json`（主窗）、`overlays.json`（本地叠加窗）、`strategy.json`（攻略 WebView，空权限）、`special-ops-profit.json`（Moligod 隐藏窗，空权限） |
| `src-tauri/src/tool_base.rs` | `ToolLogic` trait 与 `ToolState<T>` 泛型基座，统一配置持久化、Bootstrap 构建与事件发送 |
| `src-tauri/src/sync_tool.rs` | `SyncToolLogic` 同步基座与全局生命周期注册表，供计时器、计数器与连发器复用 |
| `src-tauri/src/special_ops/` | 特勤处多账号调度、WeGame 记住密码 OCR/剪贴板切号、游戏导航、四制作台、子弹兑换、KKRB/Moligod 利润筛选、限时商品与交易行购买 |
| `src-tauri/src/practical_tools/` | 实用小工具后端：自动全自动切枪图标识别与连发切换、爆破下包进度识图/识色倒计时 |
| `src-tauri/src/morse/` | 摩斯密码三区域截屏、二值化轮廓检测、解码与自动输入 |
| `src-tauri/src/fingerprint/` | 指纹锁名条 OCR / 图库回退认人、九宫格档位判定、NCC 匹配与按序点击（内置 9 人纹路位于 `src-tauri/resources/fingerprint/`） |
| `src-tauri/src/timer/` · `counter/` · `rapidfire/` | 计时器、计数器（独立运行态持久化）与按住连发（独立 OS worker 线程） |
| `src-tauri/src/recognition/` | 快捷键 / 模板匹配 / 多区域识色监听（`Semaphore(2)` 限流）与音频 / 按键 / 点击效果执行 |
| `src-tauri/src/privacy_screen.rs` · `wgc_capture.rs` | 独立线程 Win32 息屏遮罩与 WGC 透视截屏实现 |
| `src-tauri/src/hotkeys.rs` · `key_suppressor.rs` | 基于 `willhook` 的全局热键管理（scope 与冲突策略）及 `WH_KEYBOARD_LL` 按键吞噬 |
| `src-tauri/src/profile/` · `settings.rs` | 多配置快照切换、导入导出、异常配置自动备份回退与原子替换写盘（`%APPDATA%\org.izrino.delta-auto-tools\`） |
| `src-tauri/src/theme/` · `logging/` · `about/` | 主题引擎、按天轮转日志（优先写入安装目录 `logs/`，不可写时回退至本地应用数据目录）与 Tauri 更新器 |

## 快速开始

### 1. 安装预编译版本

从 [GitHub Releases](https://github.com/IZRINO/delta-auto-tools/releases/latest) 下载 Windows x64 NSIS 安装包（`delta-auto-tools_<version>_x64-setup.exe`），支持直接覆盖安装。

- **正式版**：随附 `.exe.sig` minisign 签名与 `latest.json` 清单，现有用户可在应用内「设置 → 关于」检查并更新。
- **Beta 预发布版**：仅提供无签名 `.exe`；应用内检查更新仍指向正式版端点，发布更高或同号正式版时自动提示升级。
- **运行权限**：程序清单声明了 `requireAdministrator`，启动时会触发一次 UAC，用于全局热键钩子、输入模拟及 WeGame 切号免重复提权。

### 2. 从源码构建与运行

环境要求：Windows x64、[Bun](https://bun.sh/)、Node.js（CI 使用 `24`）、[Rust](https://rustup.rs/) stable（含 `clippy`、`rustfmt`）以及 [Tauri 2 前置条件](https://v2.tauri.app/start/prerequisites/)（WebView2、Visual Studio「使用 C++ 的桌面开发」MSVC 工具链）。

```powershell
# 安装前端依赖
bun install

# 启动完整桌面开发环境（必须使用管理员 PowerShell）
bun run tauri dev
```

<details>
<summary><strong>常用开发与质量门禁命令</strong></summary>

```powershell
bun run dev            # 仅启动浏览器 UI 预览（热键、截屏与原生保存不可用）
bun run build          # TypeScript 类型检查 + Vite 前端构建
bun run test           # 运行前端 Vitest 单元测试
bun run test:coverage  # 运行前端测试并校验覆盖率阈值
bun run check          # 执行 scripts/check.ps1 全量质量门禁
```

`scripts/check.ps1` 按顺序执行：TypeScript 检查 → Vitest 测试 → 前端覆盖率 → `cargo fmt --check` → `cargo clippy --all-targets -- -D warnings` → `cargo test -- --test-threads=1`（串行避免 Windows 进程 / 窗口句柄测试竞态）。`v1.1.0` 的实测验证与既有 Clippy 告警说明见 [v1.1.0 更新说明](docs/releases/v1.1.0.md#验证结果)。

</details>

<details>
<summary><strong>构建 Windows 安装包（正式版 / Beta）</strong></summary>

正式版构建依赖 Tauri minisign 签名私钥（首次运行 `scripts/setup-update-key.ps1` 生成至 `$env:USERPROFILE\.tauri\delta-auto-tools.key`，切勿入库）：

```powershell
# 正式版签名构建（产出 .exe 与 .exe.sig）
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\build-release.ps1

# 生成 Tauri 更新器清单 latest.json
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\generate-latest-json.ps1

# Beta 预发布版无签名构建（仅产出 .exe）
bun run tauri build --config src-tauri/tauri.beta.conf.json
```

安装包输出至 `src-tauri\target\release\bundle\nsis\`，`latest.json` 输出至 `src-tauri\target\release\bundle\latest.json`。完整发版步骤见 [部署与发布指南](droid-wiki/deployment.md)。

</details>

## 特勤处使用

局内工具打开对应页面配好热键与区域即可使用；特勤处多账号自动化涉及跨账号登录与键鼠接管，启动前需完成一次性准备：

- 工具**不会**替你输入密码登录 WeGame。每个目标 QQ（唯一纯数字）必须先在 WeGame 中手动登录并勾选「记住密码」，同时建议将游戏置顶到 WeGame 列表。
- 推荐配置顺序：
  1. 在「全局配置」中选择 WeGame 与游戏可执行文件路径。
  2. 填写默认制作台时长（1 分钟至 168 小时）、制作物品选择点击点与每日子弹目标（普通子弹排在赛季子弹前）。
  3. 添加待轮换的 QQ 账号，按需开启单账号独立设置。
  4. 完成点击区域、识别区域与参考图校准，对所有必需模板点击「测试」直至通过。
  5. 依次执行登录、导航、制作、子弹与限时商品试运行。
  6. 按每个账号当前真实进度完成一次人工校正。
  7. 点击「继续」，通过前置检查后将到期任务交给自动调度。
- 执行期间会占用键鼠，请先关闭可能遮挡游戏或 WeGame 的窗口；紧急停止热键仅在特勤处操作期间生效。

完整步骤、校准项、失败语义与常见问题排查见 [特勤处自动化使用教程](docs/特勤处使用教程.md)。

## 文档导航

| 主题 | 文档 |
| --- | --- |
| **入门与发布** | [特勤处使用教程](docs/特勤处使用教程.md) · [Wiki 概览](droid-wiki/overview/index.md) · [快速上手](droid-wiki/overview/getting-started.md) · [部署与发布](droid-wiki/deployment.md) · [v1.1.0 更新说明](docs/releases/v1.1.0.md) |
| **架构与决策** | [系统架构](droid-wiki/overview/architecture.md) · [术语表](droid-wiki/overview/glossary.md) · [ADR 决策记录](docs/adr) · [项目审计报告](docs/audits/2026-10-20-project-audit.md) · [日志系统 Spec](docs/logging-system-spec.md) · [开发规范与约定](droid-wiki/how-to-contribute/patterns-and-conventions.md) · [AGENTS.md](AGENTS.md) |
| **功能模块** | [功能索引](droid-wiki/features/index.md) · [特勤处](droid-wiki/features/special-ops.md) · [摩斯密码](droid-wiki/features/morse.md) · [指纹密码](droid-wiki/features/fingerprint.md) · [识别触发](droid-wiki/features/recognition.md) · [连发器](droid-wiki/features/rapidfire.md) · [计时器](droid-wiki/features/timer.md) · [计数器](droid-wiki/features/counter.md) · [攻略网站](droid-wiki/features/strategy.md) · [关于与更新](droid-wiki/features/about.md) |
| **底层系统与参考** | [系统索引](droid-wiki/systems/index.md) · [工具基座](droid-wiki/systems/tool-base.md) · [同步基座](droid-wiki/systems/sync-tool.md) · [热键系统](droid-wiki/systems/hotkeys.md) · [按键吞噬](droid-wiki/systems/key-suppressor.md) · [透明叠加窗](droid-wiki/systems/overlay-windows.md) · [配置快照](droid-wiki/systems/profile-system.md) · [主题引擎](droid-wiki/systems/theme-engine.md) · [配置项参考](droid-wiki/reference/configuration.md) · [依赖清单](droid-wiki/reference/dependencies.md) |

## 免责声明与许可

三角洲行动工具为独立开源项目，与《三角洲行动》、WeGame 及相关发行方无任何关联或背书。本项目仅供个人学习与本地辅助研究，使用自动化或输入模拟工具可能违反游戏服务条款，请自行评估并承担相应风险。

内置指纹锁 9 人档案纹路图来自 [Binbin-miao/DeltaForcePwdTool](https://github.com/Binbin-miao/DeltaForcePwdTool)（GPL-3.0），纹路截自游戏局内指纹锁，版权归游戏发行方所有，详见 [`src-tauri/resources/fingerprint/SOURCE.txt`](src-tauri/resources/fingerprint/SOURCE.txt)（仅含指纹图，不含名条）。

源代码基于 [GNU General Public License v2.0 或更高版本 (GPL-2.0-or-later)](LICENSE) 开源。

## 赞助作者

如果这个工具帮到了你，欢迎请作者喝杯咖啡。

| 微信赞赏 | 支付宝 |
| --- | --- |
| <img src="docs/images/wechat-sponsor.png" alt="微信赞赏码" width="240" /> | <img src="docs/images/alipay-sponsor.jpg" alt="支付宝收款码" width="240" /> |
