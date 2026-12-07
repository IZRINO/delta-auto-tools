# 配置

## 设置文件

工具设置为 JSON 文件，存放于 Tauri `app_config_dir`（Windows 通常为 `%APPDATA%\org.izrino.delta-auto-tools\`）。公共设置写入先生成同目录临时文件，再替换目标文件。Windows 使用 `MoveFileExW`。见 [设置读写](../../src-tauri/src/settings.rs)。

| 文件 | 工具 | 内容 |
|------|------|------|
| `morse_settings.json` | 摩斯密码 | `enabled`、热键、识别区域、自动输入和点击链 |
| `fingerprint_settings.json` | 指纹密码 | `enabled`、热键、名条和九宫格区域、图库配置、自动点击链 |
| `timer_settings.json` | 计时器 | `timerEnabled`、timers 数组（duration、direction、hotkey）、display 设置 |
| `counter_settings.json` | 计数器 | `counterEnabled`、counters 数组（startValue、hotkey）、display 设置 |
| `rapidfire_settings.json` | 连发器 | `rapidfireEnabled`、cards 数组（trigger、target、interval、jitter、spacing、no-append）、compensation delay |
| `recognition_settings.json` | 识别触发 | `recognitionEnabled`、cards 数组（trigger mode、`hotkeyRepeatMode`、activation、effects、cooldown、probes） |
| `theme_settings.json` | 主题 | `activeThemeId`、自定义主题与 token overrides |
| `profile_settings.json` | 配置方案 | `profiles`、`activeProfileId`、`nextProfileNumber` |
| `special_ops_settings.json` | 特勤处 | 总开关、暂停状态、账号业务与运行态、校准目标、固定等待、利润筛选、限时商品及交易行配置 |
| `practical_tools_settings.json` | 实用小工具 | 总开关、两个子工具开关、识别区域、枪械按键和模拟输入时序、倒计时与悬浮窗布局 |
| `privacy_screen_settings.json` | 息屏 | `closeHotkey`、`imagePath` |
| `counter_state.json` | 计数器（运行态） | 累积计数器值（独立于配置） |
| `log_settings.json` | 日志 | 全局日志级别、按模块覆盖 |

启动时初始化的工具见 [入口](../../src-tauri/src/lib.rs)。配置方案包含七类工具设置，具体字段和校准图片处理见 [Profile 系统](../systems/profile-system.md)。

Recognition Hotkey 卡片的 `hotkeyRepeatMode` 可取 `once` 或 `whileHeld`，缺失时按 `once` 读取。`whileHeld` 要求 `cooldownMs >= 10`。`once` 允许 `cooldownMs = 0`。RegionWatch 和 ColorWatch 保存时将该字段归一为 `once`。见 [识别设置类型](../../src-tauri/src/recognition/types.rs)。

特勤处自动暂停时写入 `pausedReason`（`string | null`，缺失按 `null` 读取）。手动暂停和继续均清除此字段。保存表单时沿用进程内的 `paused` 与 `pausedReason`。见 [特勤处设置与命令](../../src-tauri/src/special_ops/mod.rs)。

军需处入口使用 `ammoSupplyDelayMs` 和 `ammoTacticalDelayMs`，依次控制点击 `ammo.supply`、`ammo.enterSupply` 前的等待。`limitedSupply.researchDelayMs` 是点击研发部门后、识别 `limited.ready` 前的等待，允许 0–60000 ms，默认 3000 ms。见 [限时商品设置](../../src-tauri/src/special_ops/limited_supply.rs)与[执行流程](../../src-tauri/src/special_ops/limited_supply_runtime.rs)。

## Tauri 配置

主配置的字段见 [tauri.conf.json](../../src-tauri/tauri.conf.json)。

- `productName`：`delta-auto-tools`
- `identifier`：`org.izrino.delta-auto-tools`
- 窗口：1280 × 800，最小 1280 × 800
- Bundle target：`nsis`，打包包含 `resources/fingerprint/**/*`
- Updater：GitHub Releases 端点，`installMode: "passive"`，`pubkey`（公开签名密钥）
- 生产 CSP：默认仅允许 `'self'`；`connect-src` 额外允许 Tauri `ipc:` / `http://ipc.localhost`；图片额外允许 `asset:` / `http://asset.localhost` / `data:` / `blob:`；仅 style 允许现有 inline 样式
- 开发 CSP：在生产规则上额外放行 `ws://localhost:1420` / `ws://localhost:1421` 供 Vite HMR
- `createUpdaterArtifacts: true`（构建时生成 .sig 文件）

[Beta 覆盖配置](../../src-tauri/tauri.beta.conf.json)仅将 `bundle.createUpdaterArtifacts` 设为 `false`。构建命令见 [部署与发布](../deployment.md#beta-构建)。

## Capabilities

Capability 按窗口或 WebView 的信任边界划分。

| 文件 | 匹配窗口/WebView | 权限边界 |
|------|------------------|----------|
| [default.json](../../src-tauri/capabilities/default.json) | `main` | event listen/unlisten、WebView 创建、窗口与几何操作、dialog open/save、HTTP(S) open-url、restart |
| [overlays.json](../../src-tauri/capabilities/overlays.json) | 常规工具、特勤处和实用小工具的指定窗口 label | event listen/unlisten、窗口移动/缩放/显示/隐藏/销毁 |
| [strategy.json](../../src-tauri/capabilities/strategy.json) | 远程 `strategy-content` | HTTP(S)，`local: false`，`permissions: []` |
| [special-ops-profit.json](../../src-tauri/capabilities/special-ops-profit.json) | 远程 `special-ops-profit-*` | `https://moligod.com/*`，`local: false`，`permissions: []` |

新增前端 Tauri core/plugin API 时，应按调用窗口添加精确的 `allow-*`。应用自定义 command 注册规则见 [开发流程](../how-to-contribute/development-workflow.md#tauri-command-检查清单)。

## 环境变量

| 变量 | 用途 |
|------|------|
| `TAURI_SIGNING_PRIVATE_KEY` | 签名正式版构建的私钥内容（生成 .sig 必需） |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | 签名密钥的可选密码 |
| `TAURI_DEV_HOST` | 设置后 Vite 使用该主机，HMR WebSocket 使用端口 1421 |

见 [签名脚本](../../scripts/build-release.ps1)与 [Vite 配置](../../vite.config.ts)。

## 主题 CSS token

战地控制台使用 daisyUI 的语义 token，Tailwind 别名定义在 `@theme inline`。夜航黑标使用独立的 `bm-*` 样式。见 [全局 CSS](../../src/App.css)、[黑标样式](../../src/blackmark-shell.css)与[主题引擎](../systems/theme-engine.md)。

| Token | 用途 |
|------|------|
| `--color-base-100` / `--color-base-200` / `--color-base-300` | 基础背景、容器表面与边框层级 |
| `--color-base-content` | 基础前景文字 |
| `--color-primary` / `--color-primary-content` | 主操作及其文字 |
| `--color-error` / `--color-error-content` | 错误状态及其文字 |
| `--radius-selector` / `--radius-field` / `--radius-box` | 选择器、输入件与容器的圆角 |
| `--border` | 边框宽度 |

## 配置恢复策略

- 通用 `load_settings` 遇到损坏 JSON 时，会把原文件重命名为 `<file>.corrupt-<timestamp>`，并返回默认配置，避免单个配置文件阻断 Tauri setup。
- 工具启动阶段遇到语义非法配置（例如字段组合无法 normalize）时，会把对应工具配置重命名为 `<file>.invalid-<timestamp>`，然后用默认配置重试初始化。Recognition 会同时检查当前 `recognition_settings.json` 和旧版迁移文件 `audio_settings.json`。
- 文件读取失败仍返回错误。见 [通用设置读写](../../src-tauri/src/settings.rs)和[旧版识别设置迁移](../../src-tauri/src/recognition/settings.rs)。
