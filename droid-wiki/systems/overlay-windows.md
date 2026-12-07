# 透明叠加窗

计时器、计数器、连发器和实用小工具使用透明、置顶、点击穿透的显示窗。位置校准和区域选择窗接收用户输入。特勤处另外提供校准窗和运行提示窗。参见 [前端 mode 列表](../../src/lib/overlay-windows.ts)。

## 窗口 label

| Label | 工具 | 用途 |
|-------|------|------|
| `timer-display` | 计时器 | 显示计时器卡片的倒计时/正计时与进度 |
| `timer-position` | 计时器 | 拖拽校准显示位置的窗口 |
| `counter-display` | 计数器 | 显示计数器当前值 |
| `counter-position` | 计数器 | 位置校准窗口 |
| `rapidfire-display` | 连发器 | 显示触发键到目标键映射与开火状态 |
| `rapidfire-position` | 连发器 | 位置校准窗口 |
| `morse-overlay` | Morse | 全屏透明区域选择叠加窗 |
| `fingerprint-overlay` | 指纹 | 名条、候选九宫格、档案槽、额外点击区域框选 |
| `recognition-overlay` | 识别触发 | 监听区域、识色探针、自定义点击区域选择叠加窗 |
| `special-ops-calibration-*` | 特勤处 | `?mode=special-ops-calibration`，点击点或识别区域校准 |
| `special-ops-operation` | 特勤处 | `?mode=special-ops-operation`，运行步骤、倒计时与停止提示 |
| `practical-tools-bomb-progress` | 实用小工具 | `?mode=practical-tools-display`，爆破下包进度 |
| `practical-tools-auto-indicator` | 实用小工具 | `?mode=practical-tools-auto-indicator`，模拟连发状态提示 |
| `practical-tools-region-selection` | 实用小工具 | `?mode=practical-tools-region`，图标、提示或识色区域校准 |

计时器、计数器和部分连发器窗口按组使用带后缀的 label。息屏遮罩运行于独立 Win32 线程。参见 [叠加窗 capability](../../src-tauri/capabilities/overlays.json) 和 [息屏](../features/privacy-screen.md)。

## 显示窗口

显示窗口（`*-display`）创建时具有以下属性：

- 透明背景（不套用主窗口的纸面风格）
- 无边框（no decorations）
- 始终置顶（always on top）
- 不显示在任务栏（skip taskbar）
- 点击穿透（鼠标事件传递给下方窗口）
- 计时器、计数器和连发器按卡片数计算显示高度
- 爆破下包进度窗使用自身的宽高设置

前端通过 `src/App.tsx` 中的 `?mode=` 查询参数渲染这些窗口，提前返回 overlay 内容而非主壳层。mode 名单在 `src/lib/overlay-windows.ts`，与 `ThemeProvider` 共用：overlay 强制当战地，不写 `data-ui-world`，不加载黑标碳纤。

## 位置窗口

位置窗口（`*-position`）是小型校准风格窗口，用户拖拽以定位显示窗口。可使用靶心/十字线视觉风格。通过 `?mode=*-position` 进入。

拖拽流程：

1. 前端调用 `xxx_begin_position_selection` 打开位置窗口
2. 用户拖拽窗口到目标屏幕位置
3. `PositionMoveQueue` 用 `requestAnimationFrame` 合并同帧坐标；最多一个 `xxx_position_moved` in-flight，调用使用 `log: false`
4. mouseup / Enter / Escape 先 `flush()` 最终坐标；`xxx_position_commit`（Enter 键）不会越过尚未完成的 moved invoke
5. `xxx_position_cancel`（Escape 键）放弃并关闭

位置状态机的核心逻辑在 [同步工具基座](sync-tool.md) 的 `apply_position_event` 中实现。

### 运行态更新

计时器、计数器、连发器用轻量 `runs-changed` 事件更新显示窗。拖拽位置时，前端合并当前帧坐标并关闭移动命令日志。参见 [计时器事件](../../src-tauri/src/timer/events.rs)、[计数器事件](../../src-tauri/src/counter/events.rs)、[连发器事件](../../src-tauri/src/rapidfire/events.rs) 和 [移动队列](../../src/components/ui/position-move-queue.ts)。

## 区域选择叠加窗

Morse、指纹和识别触发分别通过 `?mode=overlay`、`?mode=fingerprint-overlay`、`?mode=recognition-overlay` 选择区域。特勤处和实用小工具各有独立模式与提交命令。参见 [mode 分派](../../src/App.tsx)。

## 共享组件

前端跨工具复用 overlay 基础设施：

| 组件 | 文件 | 用途 |
|------|------|------|
| `SyncOverlayWindow` | `src/components/app/sync-overlay-window.tsx` | 计时器/计数器/连发器共享的显示/位置窗口包装 |
| `PositionMoveQueue` | `src/components/ui/position-move-queue.ts` | rAF latest-point 合并、单 in-flight 与最终坐标 flush barrier |
| `MorseOverlay` | `src/components/app/morse-overlay.tsx` | Morse 区域选择全屏叠加窗 |
| `FingerprintRegionOverlay` | `src/components/app/fingerprint-overlay.tsx` | 指纹名条/候选/档案框选 |
| `RecognitionRegionOverlay` | `src/components/app/recognition-overlay.tsx` | 识别触发区域、探针、点击区域框选 |

## 集成点

- [计时器](../features/timer.md)、[计数器](../features/counter.md)、[连发器](../features/rapidfire.md) 各自拥有显示窗口和位置窗口
- [Morse](../features/morse.md) 拥有区域选择叠加窗
- [指纹密码](../features/fingerprint.md) 拥有名条/候选/档案框选叠加窗
- [识别触发](../features/recognition.md) 共享 overlay 流程用于监听区域、探针和点击区域选择
- [特勤处](../features/special-ops.md) 独立显示校准和运行提示
- [实用小工具](../features/practical-tools.md) 独立显示下包进度、自动全自动状态和框选流程
- `src-tauri/src/overlay_utils.rs` 提供共享的叠加窗创建与尺寸计算工具函数
- settings/结构变化通过 `state-changed`，运行态通过轻量 `runs-changed` 同时发到 `main` 和显示窗口

## 修改入口

- 新增工具的显示窗口：在工具模块中调用 `WebviewWindowBuilder` 创建透明窗口，设置 `?mode=` 查询参数
- 修改窗口样式：调整 `WebviewWindowBuilder` 的 flag 链
- 修改位置校准流程：复用 [同步工具基座](sync-tool.md) 的 `apply_position_event`

## 关键源文件

| 文件 | 用途 |
|------|------|
| `src-tauri/src/overlay_utils.rs` | 共享 overlay/位置窗口创建工具函数 |
| `src/components/app/sync-overlay-window.tsx` | 共享前端显示/位置窗口组件 |
| `src/App.tsx` | `?mode=` 查询参数分支进入 overlay 窗口 |
