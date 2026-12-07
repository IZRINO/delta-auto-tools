# 全局总开关

全局总开关通过 `AtomicBool` 管理。应用启动时开启。关闭后阻止 `HotkeyManager` 分发业务回调，并调用生命周期注册表中的停止处理。参见 [全局状态实现](../../src-tauri/src/global_state.rs) 和 [启动注册](../../src-tauri/src/lib.rs)。

## 工作原理

```mermaid
graph TD
    SwitchOff["global_set_enabled(false)"] --> Store["AtomicBool = false"]
    Store --> Emit["emit global://enabled-changed"]
    Emit --> Frontend["前端显示关闭横幅"]
    SwitchOff --> Stop["stop_active_sessions<br/>ToolLifecycleRegistry.stop_all"]
    Stop --> T["计时器、计数器、连发器停止运行并隐藏显示窗"]
    Stop --> Calibration["取消摩斯、指纹区域选择"]
    Stop --> Recognition["停止识别触发会话、监听和播放"]
    Stop --> Auxiliary["停止实用小工具和特勤处运行并关闭息屏"]
```

`HotkeyManager` 在键盘事件分发时检查 `GlobalState::enabled()`。关闭时仍更新按下、松开状态。参见 [热键实现](../../src-tauri/src/hotkeys.rs)。

### 关闭与恢复

关闭会隐藏计时器、计数器、连发器显示窗，取消摩斯和指纹框选，停止识别监听、工具会话和按键抑制。实用小工具停止运行，特勤处 disarm，已打开的息屏关闭。参见 [停止处理注册](../../src-tauri/src/lib.rs)。

重新开启时按工具设置恢复计时器、计数器、连发器显示窗和热键，恢复识别触发 watcher 及实用小工具热键。特勤处调度使用自身的继续入口。参见 [恢复入口](../../src-tauri/src/global_state.rs) 和 [特勤处调度](../features/special-ops.md#多账号自动轮次)。

## 命令

| 命令 | 说明 |
|------|------|
| `global_get_enabled` | 返回当前布尔值 |
| `global_set_enabled(enabled)` | 设置开关，emit `global://enabled-changed`，关闭时停止所有会话 |

## 事件

`global://enabled-changed` 向 `main` 窗口发送布尔值。`useGlobalEnabled` 保存该状态，关闭时工具页显示「全局已关闭」。参见 [Provider](../../src/hooks/use-global-enabled.tsx) 和 [主窗口提醒](../../src/App.tsx)。

## 前端集成

黑标与战地顶栏均有全局总开关。攻略网站页保持正常浏览。参见 [应用分派](../../src/App.tsx) 和 [攻略网站](../features/strategy.md)。

## 集成点

- [热键系统](hotkeys.md) 监听线程每个事件检查 `GlobalState::enabled()`
- [同步工具基座](sync-tool.md) 的 `ToolLifecycleRegistry` 提供所有工具的全局停止入口
- [按键抑制器](key-suppressor.md) 的 `clear_all_suppressions` 在关闭时调用
- [计时器](../features/timer.md)、[计数器](../features/counter.md)、[连发器](../features/rapidfire.md) 在恢复时重建窗口和热键

## 关键源文件

| 文件 | 用途 |
|------|------|
| `src-tauri/src/global_state.rs` | `GlobalState` 结构体、`global_get_enabled` / `global_set_enabled` 命令、`restore_active_windows` |
| `src/hooks/use-global-enabled.tsx` | 前端 Provider 和 hook |
| `src/App.tsx` | `GlobalSwitch` 和 `GlobalDisabledBanner` 组件 |
