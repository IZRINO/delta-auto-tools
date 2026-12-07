# 模式与约定

## Rust serde

面向前端的 Rust 结构体使用 `#[serde(rename_all = "camelCase")]`。适用对象包括 settings、bootstrap、运行态与事件 DTO。TypeScript 类型采用同一字段名，例如 `startValue`。[计数器类型](../../src-tauri/src/counter/types.rs)

## 错误处理

使用 `Result` 的命令向前端返回中文错误信息。`AppError` 可序列化为字符串。[错误类型](../../src-tauri/src/app_error.rs)

Mutex 中毒时，工具返回中文「已损坏」错误。`ToolState::lock_inner` helper 集中处理此逻辑。

## Bootstrap/form 双状态

容器页（`morse-page.tsx`、`timer-page.tsx` 等）同时持有 `bootstrap` 状态（来自 Rust，不可变）和 `form` 状态（本地草稿）。两者通过 `JSON.stringify` 比较检测脏状态。`useBootstrapForm` hook（`src/hooks/use-bootstrap-form.ts`）封装此逻辑。form 分歧时，通过 `useAutosave`（`src/hooks/use-autosave.ts`）触发 400ms 防抖 autosave，调用工具的 `xxx_save_settings` 命令。

`LatestSaveQueue` 保证每个工具最多只有一个 in-flight save；保存期间继续编辑时，等待区只保留最新 snapshot。当前 save 失败不会阻断等待中的最新 snapshot，各 caller 只接收自己所属保存批次的结果。`autosaveVersionRef` 仅阻止旧响应回写较新的本地 form，不承担后端并发控制。

Profile 快照包含 `morse`、`timer`、`counter`、`rapidfire`、`recognition`、`specialOps`、`practicalTools` 七个可选字段。`specialOps` 的校准参考图保存路径。指纹密码、息屏、主题各自持久化。[快照类型](../../src-tauri/src/profile/types.rs#L21) · [应用流程](../../src-tauri/src/profile/apply.rs)

这七类工具中持久化 Profile 配置的命令传入 `settingsRevision`，包括提交位置或区域的命令。`SettingsCoordinator` 持有 revision guard 后检查请求，再执行写入与状态更新。Profile 切换串行执行，成功或已开始产生副作用时递增 revision。前端保存队列还绑定 Profile 身份和页面生命周期。[配置协调器](../../src-tauri/src/settings.rs#L96) · [表单同步](../../src/hooks/use-bootstrap-form.ts)

## Settings/form 转换层

输入框草稿可保留 string。采用转换层的工具通过 `settingsToForm()` 生成草稿，在 `parseSettingsForm()` 中校验并生成 IPC 设置。[摩斯表单转换](../../src/components/app/morse-utils.ts)

## 事件命名

事件名集中定义为常量，例如 `MORSE_EVENTS`、`TIMER_EVENTS`。订阅时传入事件常量和 payload 类型。[前端事件映射](../../src/lib/tauri-events.ts)

前端通过 `subscribeTauriEvent` 订阅 Tauri 事件。React cleanup 可在 `listen()` 完成前触发。随后注册完成时，helper 会立即解除订阅，并拦截已清理 listener 的业务 callback。订阅失败由 helper 处理，调用方可传入 `onError`。[事件订阅](../../src/lib/tauri-listener.ts)

## 原生 shell 检测

`useNativeShell()` 检查 `__TAURI_INTERNALS__`，兼容 `__TAURI__`。工具页使用该 hook 守卫原生调用，应用壳统一呈现 `PagePreviewBanner`。[环境检测](../../src/hooks/use-native-shell.ts) · [应用入口](../../src/App.tsx)

## 透明窗口

计时器、计数器、连发器的透明窗口必须无边框、透明、置顶、点击穿透。位置设置窗口（`?mode=*-position`）可使用校准靶风格。overlay 背景必须保持透明以保持游戏可见。不要将主窗口的深色纸面风格应用到 overlay。

## 热键冲突策略

- Morse 与指纹使用 `ConflictPolicy::AllowHold`：可与连发器 hold scope 及其他 AllowHold 普通快捷键共享按键，按下后全部触发
- 计时器和计数器使用 `ConflictPolicy::AllowHold`：可与连发器的 hold scope 及其他 AllowHold 普通快捷键共享按键
- 连发器使用 `ConflictPolicy::AllowHold`（hold scope）
- 识别触发使用 `ConflictPolicy::AllowHold`。`replace_mixed_scope` 原子替换普通和 hold 注册，录制时暂停同一 scope
- 特勤处紧急停止/下一账号使用 `ConflictPolicy::Strict`：禁止跨任何 scope 复用按键

普通和 hold 绑定可在各 scope 均允许共存时响应同一按键。[分发实现](../../src-tauri/src/hotkeys.rs) · [识别触发注册](../../src-tauri/src/recognition/mod.rs)

## 样式规则

- 战地控制台保留 Radix headless 交互，使用 daisyUI 组件语义、Tailwind 工具类和 `src/App.css` token。`--border` 表示边框宽度，颜色使用对应语义色。[全局 CSS](../../src/App.css)
- 夜航黑标沿用 `bm-*` 视觉和自制 dock 图标。战地图标和 Button 内图标使用 `@remixicon/react`，Button 内标记 `data-icon="inline-start"` 或 `"inline-end"`。[设计系统](../../DESIGN.md)
- 主窗口使用应用内状态切换工具。`delta-auto-tools:active-tool:v1` 持久化受支持的工具选择。`?mode=` 留给独立窗口入口。[工具存储](../../src/components/app/active-tool.ts) · [叠加窗口](../systems/overlay-windows.md)

## 新工具页骨架

工具页复用 `ToolPageFrame` 与 `MasterSwitchCard`。规格格使用 `FieldUnit` 和 `ConfigRow`，折页触发器使用 `StampFold`。透明显示窗使用 `OverlayReadoutShell`，错误和状态提示使用 `SoftAlert` 或带标题的 `InlineNotice`。[共享组件](../../src/components/app/app-ui.tsx)

## 文档中的文件引用

源文件和文档链接使用相对于当前 Markdown 文件的路径。源码行号使用 GitHub `#Lxx` 片段。[示例](../../src-tauri/src/morse/decoder.rs#L14)
