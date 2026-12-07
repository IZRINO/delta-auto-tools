# 背景与设计决策

本页记录当前实现的设计约束和历史迁移。

## 设计决策

### Windows 原生能力与前端分工

Rust 负责 Windows 键盘钩子、截屏和模拟输入。React 页面通过 Tauri command 读取状态、保存配置和发起操作。桌面进程通过 manifest 请求管理员权限。[系统架构](../overview/architecture.md) · [Windows manifest](../../src-tauri/windows/app.manifest)

### 统一管理业务热键

`HotkeyManager` 用共享的 `willhook` 键盘钩子分发各工具 scope，并集中检查键位冲突。需要吞掉物理按键时，按键抑制器另行安装低级钩子。[热键系统](../systems/hotkeys.md) · [按键抑制器](../systems/key-suppressor.md)

### 为什么用 `?mode=` 而非路由

各 Tauri 悬浮窗加载同一前端入口。`App.tsx` 根据 `?mode=overlay`、`?mode=timer-display` 等参数选择窗口内容，并设置透明背景所需的 `data-overlay-mode`。[透明叠加窗](../systems/overlay-windows.md)

### 为什么用 bootstrap/form 双状态模式

`bootstrap` 保存后端返回的已确认状态，`form` 保存当前草稿。自动保存默认防抖 400 ms。保存队列按 Profile 身份和会话隔离请求，响应回填前检查编辑版本。[开发约定](../how-to-contribute/patterns-and-conventions.md)

### 为什么计数器运行态独立持久化

运行值写入 `counter_state.json`，计数器配置写入 `counter_settings.json`。Profile 快照同步计数器配置。[计数器](../features/counter.md) · [配置系统](../systems/profile-system.md)

### 攻略网站使用子 WebView

主窗口创建 `strategy-content` 子 WebView 加载远程页面，左侧保留站点导航。该远程 WebView 的 capability 没有 IPC 权限。[攻略网站](../features/strategy.md) · [Capability](../../src-tauri/capabilities/strategy.json)

### 为什么引入同步工具基座

计时器、计数器、连发器复用 `SyncToolLogic`，集中处理分组与条目规范化、热键、位置模式和运行态生命周期。[同步工具基座](../systems/sync-tool.md)

## 陷阱

### Tauri command 与 capability

应用自定义 command 注册在 `generate_handler!`。Tauri core 和 plugin API 权限按窗口配置。项目尚未全面迁移 app ACL，单独为应用 command 增加 app ACL 会改变既有 command 的可调用范围。[后端注册入口](../../src-tauri/src/lib.rs) · [配置参考](../reference/configuration.md)

### 热键冲突

同一按键可由多个 `AllowHold` scope 复用。`Strict` 与其他 scope 绑定冲突，例如特勤处的紧急停止和下一账号快捷键。[热键系统](../systems/hotkeys.md)

### 透明背景

悬浮窗样式以 `data-overlay-mode` 区分主窗口背景。变更主壳层样式时，校验悬浮窗背景保持透明。[样式入口](../../src/App.css)

## 迁移背景

`v0.15.0` 移除了历史 `delta_` API、鉴权、游戏数据、凭据存储和对应页面。旧设计保留作历史记录。[ADR-0002](../../docs/adr/0002-delta-ui-design-decisions.md) · [项目历史](../lore.md)
