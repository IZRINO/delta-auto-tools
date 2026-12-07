# 系统架构

Rust 后端负责原生截屏、输入模拟、热键、窗口管理与工具设置。React 前端持有表单草稿和导航状态，通过 Tauri IPC 读取 bootstrap、提交设置并接收运行态事件。参见 [Rust 入口](../../src-tauri/src/lib.rs) 和 [前端入口](../../src/App.tsx)。

## 整体架构

```mermaid
graph TD
    subgraph Frontend["React 前端"]
        App[App.tsx 应用壳层]
        Pages[工具页面组件]
        Hooks[共享 Hooks]
        UI["夜航黑标 / 战地控制台"]
    end

    subgraph Backend["Rust 后端"]
        Lib[lib.rs run 入口]
        ToolBase[ToolBase 泛型基座]
        SyncTool[SyncTool 同步基座]
        Modules[工具模块]
        Hotkeys[热键系统]
        Overlay[透明窗口管理]
    end

    App -->|invoke 命令| Lib
    App --> Pages
    Pages --> Hooks
    Pages --> UI
    Lib --> Modules
    Modules --> ToolBase
    Timer[计时器] --> SyncTool
    Counter[计数器] --> SyncTool
    Rapidfire[连发器] --> SyncTool
    Modules -->|emit 事件| App
    Hotkeys -->|触发回调| Modules
    Modules --> Overlay
```

## 前端入口链路

`index.html` -> `src/main.tsx` -> `src/App.tsx`

`AppShell` 通过 `useState<ToolId>` 切换工具页。主窗口默认使用 `BlackmarkShell`（夜航黑标，底部 dock），也可选 `ConsoleShell`（战地控制台，左侧导航）。`UiWorld` 存入 `localStorage`，战地配色独立保存。以下 14 种 `?mode=` 进入 overlay 组件，沿用战地主题变量。参见 [应用分派](../../src/App.tsx)、[工具导航](../../src/components/app/tool-nav.ts) 和 [mode 名单](../../src/lib/overlay-windows.ts)。

| 模式 | 用途 |
|------|------|
| `overlay` | Morse 区域框选 |
| `fingerprint-overlay` | 指纹名条、候选格、档案槽或额外点击点框选 |
| `timer-display` | 计时器透明显示 |
| `timer-position` | 计时器位置校准 |
| `counter-display` | 计数器透明显示 |
| `counter-position` | 计数器位置校准 |
| `rapidfire-display` | 连发器透明显示 |
| `rapidfire-position` | 连发器位置校准 |
| `recognition-overlay` | 识别区域、识色 probe、自定义点击区域框选 |
| `special-ops-calibration` | 特勤处校准 |
| `special-ops-operation` | 特勤处运行步骤、倒计时和控制提示 |
| `practical-tools-display` | 爆破下包进度 |
| `practical-tools-auto-indicator` | 自动全自动状态提示 |
| `practical-tools-region` | 实用小工具识别区域框选 |

### Bootstrap/Form 双状态模式

接入 `useBootstrapForm` / `useAutosave` 的工具页共享表单保存机制。

- **bootstrap**：Rust 返回的不可变规范态，包含 settings + 运行态数据
- **form**：本地可编辑草稿，脏检测通过 `JSON.stringify` 往返比较
- **Autosave**：表单变更后 debounce 400ms；`LatestSaveQueue` 保证每个工具最多一个 in-flight save，并只保留等待中的最新 snapshot

共享 hooks 在 `src/hooks/` 中实现：
- `useBootstrapForm`（`src/hooks/use-bootstrap-form.ts`）：管理 bootstrap + form 双状态、syncBootstrap、latest-wins save queue 与 Profile revision；保存绑定 Profile 身份和有效期，仅同配置有效请求可刷新 revision 重试。旧成功响应更新已保存基线，后续编辑保留并按需补存
- `useAutosave`（`src/hooks/use-autosave.ts`）：debounce + versionRef 防陈旧覆盖 + 卸载清理；撤销回原值也使旧保存响应失效
- `useHotkeyRecorder`（`src/hooks/use-hotkey-recorder.ts`）：热键录制循环
- `useNativeShell`（`src/hooks/use-native-shell.ts`）：检测 `__TAURI_INTERNALS__`，浏览器预览模式禁用原生命令

## Rust 后端模块

| 模块 | 路径 | 职责 |
|------|------|------|
| tool_base | `src-tauri/src/tool_base.rs` | 工具模块共享泛型基座：ToolLogic trait、ToolState<T> |
| sync_tool | `src-tauri/src/sync_tool.rs` | 同步工具基座：分组/条目规范化、热键重启、位置状态机、生命周期注册表 |
| global_state | `src-tauri/src/global_state.rs` | 全局总开关与 enabled-changed 事件 |
| morse | `src-tauri/src/morse/` | 截屏 -> 二值化 -> 轮廓检测 -> 摩斯解码 -> 自动输入 |
| fingerprint | [fingerprint](../../src-tauri/src/fingerprint/pipeline.rs) | 名条 OCR 认人，失败回退图库匹配。候选格定档后执行 NCC 匹配与按序点击 |
| timer | `src-tauri/src/timer/` | 多计时器，250ms tick 循环，透明窗口 |
| counter | `src-tauri/src/counter/` | 多计数器，运行态独立持久化 |
| rapidfire | `src-tauri/src/rapidfire/` | 按住触发键连发，每 session 独立 OS worker 线程 |
| recognition | `src-tauri/src/recognition/` | 快捷键/区域监听/识色三种识别来源，执行音频/按键/点击效果 |
| special_ops | [special_ops](../../src-tauri/src/special_ops/mod.rs) | 多账号制作、子弹兑换、限时商品检查、交易行购买与调度 |
| practical_tools | [practical_tools](../../src-tauri/src/practical_tools/mod.rs) | 自动全自动和爆破下包进度 |
| privacy_screen | [privacy_screen](../../src-tauri/src/privacy_screen.rs) | 独立 Win32 线程上的本机视觉遮罩 |
| wgc_capture | [wgc_capture](../../src-tauri/src/wgc_capture.rs) | 为接入该截屏路径的识别流程提供息屏期间的显示器取帧 |
| hotkeys | `src-tauri/src/hotkeys.rs` | 全局共享 willhook 键盘钩子，scope 注册，冲突检测 |
| key_suppressor | `src-tauri/src/key_suppressor.rs` | WH_KEYBOARD_LL 钩子吞噬指定按键 |
| theme | `src-tauri/src/theme/` | 3 套 daisyUI 内置主题 + 自定义 + token override |
| profile | [profile](../../src-tauri/src/profile/types.rs) | 七项工具设置快照与切换 |
| logging | `src-tauri/src/logging/` | 混合格式日志 + 按天轮转 + 链路追踪 |
| about | `src-tauri/src/about/` | 关于面板 + Tauri 官方更新器 |

### 工具基座层级

```mermaid
graph TD
    ToolLogic[ToolLogic trait] --> ToolState[ToolState T]
    ToolState --> MorseState[MorseState]
    ToolState --> FingerprintState[FingerprintState]
    ToolState --> TimerState[TimerState]
    ToolState --> CounterState[CounterState]
    ToolState --> RapidfireState[RapidfireState]
    ToolState --> RecognitionState[RecognitionState]
    SyncToolLogic[SyncToolLogic trait] --> ToolState
    SyncToolLogic --> TimerLogic
    SyncToolLogic --> CounterLogic
    SyncToolLogic --> RapidfireLogic
```

`ToolLogic` 为接入 `ToolState<T>` 的模块提供状态抽象。`SyncToolLogic` 增加分组规范化、热键重启和位置状态机，供计时器、计数器、连发器复用。参见 [工具基座](../systems/tool-base.md) 和 [同步工具基座](../systems/sync-tool.md)。

## Tauri IPC 模式

- **命令调用**：`invoke<XxxBootstrap>("tool_action", { params })`
- **事件监听**：`subscribeTauriEvent<XxxPayload>(EVENTS.xxx, callback)`，事件名格式 `{tool}://{event}`
- 后端在 `src-tauri/src/*/events.rs` 定义事件常量，前端通过 `src/lib/tauri-events.ts` 的事件常量与 `src/lib/tauri-listener.ts` helper 订阅

## 设置持久化

所有工具设置以 JSON 文件保存在 Tauri app config 目录（`%APPDATA%/org.izrino.delta-auto-tools/`）：

| 文件 | 内容 |
|------|------|
| `morse_settings.json` | 摩斯识别配置 |
| `fingerprint_settings.json` | 指纹密码配置 |
| `timer_settings.json` | 计时器配置 |
| `counter_settings.json` | 计数器配置 |
| `counter_state.json` | 计数器运行态（独立持久化） |
| `rapidfire_settings.json` | 连发器配置 |
| `recognition_settings.json` | 识别触发配置 |
| `special_ops_settings.json` | 特勤处配置和账号业务状态 |
| `practical_tools_settings.json` | 实用小工具配置 |
| `privacy_screen_settings.json` | 息屏图片路径和关闭热键 |
| `theme_settings.json` | 主题配置 |
| `profile_settings.json` | 配置快照元数据 |

`ToolSettingsSnapshot` 包含 `morse`、`timer`、`counter`、`rapidfire`、`recognition`、`special_ops`、`practical_tools`，JSON 中后两项为 `specialOps` 和 `practicalTools`。特勤处校准引用保留图片路径。指纹密码、息屏与主题独立保存。参见 [快照类型](../../src-tauri/src/profile/types.rs) 和 [应用流程](../../src-tauri/src/profile/apply.rs)。

设置写入先创建唯一临时文件，再原子替换。`SettingsCoordinator` 串行化纳入 Profile 的工具保存和配置切换，通过 `settingsRevision` 拒绝旧请求。参见 [settings.rs](../../src-tauri/src/settings.rs)。

## 透明窗口系统

显示、位置和框选窗口各有原生窗口 label。显示窗置顶并点击穿透，位置或框选窗接收所需输入。息屏用独立 Win32 窗口。攻略页用主窗口内嵌的 `strategy-content` 子 WebView。参见 [透明叠加窗](../systems/overlay-windows.md)、[息屏](../features/privacy-screen.md) 和 [攻略网站](../features/strategy.md)。

## 设计方向

基础组件保留 Radix headless 交互。战地控制台使用 daisyUI、Tailwind CSS 与 `src/App.css` token，默认配色为黑红 `valentine`。夜航黑标使用独立壳层和 `--bm-*` 样式，可切换夜航或日间。参见 [设计规范](../../DESIGN.md) 和 [主题引擎](../systems/theme-engine.md)。
