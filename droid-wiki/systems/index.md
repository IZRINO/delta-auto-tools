# 系统

本节记录工具共享状态、热键、窗口、主题和配置基础设施。

- [工具基座](tool-base.md) - 通用 `ToolState<T>` 层，统一处理 settings、bootstrap 与错误
- [同步工具基座](sync-tool.md) - 扩展 ToolBase，为计时器、计数器、连发器提供共享生命周期管理
- [热键系统](hotkeys.md) - 共享 `HotkeyManager`，基于 willhook 键盘钩子，支持 scope 注册与冲突检测
- [按键抑制器](key-suppressor.md) - `WH_KEYBOARD_LL` 钩子，吞掉物理按键事件同时保留热键回调
- [透明叠加窗](overlay-windows.md) - 透明、点击穿透、置顶的窗口基础设施
- [全局总开关](global-state.md) - 停止已注册工具的运行态，阻止共享热键回调
- [日志系统](logging.md) - 文件日志，支持按天轮转、session ID 与链路追踪
- [主题引擎](theme-engine.md) - 战地控制台内置黑红、暗橄榄琥珀、浅蓝红调。夜航黑标使用独立壳层
- [配置系统](profile-system.md) - 七项工具设置快照与切换
