# 术语表

Delta Auto Tools 中可能对新读者不直观的术语。

| 术语 | 含义 |
|------|------|
| Bootstrap | 工具提供的初始状态。字段按模块区分，通常含 settings 和所需运行态。 |
| Form | 前端本地可编辑草稿状态，从 bootstrap 派生。通过 `JSON.stringify` 比较做脏检测。 |
| Autosave | 表单与 bootstrap 分歧时触发的 400ms 防抖保存。通过 `autosaveVersionRef` 防止陈旧覆盖。 |
| 透明叠加窗（Overlay window） | 用于显示、提示或校准的原生窗口。显示窗点击穿透，校准窗接收输入。息屏独立使用 Win32 视觉遮罩。 |
| 位置窗口（Position window） | 拖拽校准叠加窗位置的窗口。通过 `?mode=*-position` 进入。 |
| 显示窗口（Display window） | 显示计时器、计数器、连发器或实用小工具进度的透明叠加窗。各模式参见 [窗口表](./architecture.md#前端入口链路)。 |
| Scope | 命名的热键注册组（如 `"morse"`、`"timer"`、`"counter"`、`"rapidfire"`）。`HotkeyManager` 检测跨 scope 冲突。 |
| Hold action | 在按下和松开时都触发的热键（连发器使用），与仅在按下时触发一次的普通热键相对。 |
| ConflictPolicy | `Strict`（禁止跨 scope 复用按键）或 `AllowHold`（允许与其他 AllowHold 绑定复用同一按键，普通与 hold 均可；按下后全部触发）。计时器/计数器/摩斯/指纹和连发器使用 AllowHold；特勤处紧急停止/下一账号使用 Strict。 |
| KeySuppressor | 第二个 `WH_KEYBOARD_LL` 钩子，吞噬物理按键事件使其不到达前台应用，同时仍触发热键回调。懒加载启动。 |
| ToolBase | `src-tauri/src/tool_base.rs` 中的泛型层，通过 `ToolState<T: ToolLogic>` 为每个工具模块提供共享 settings/bootstrap/error 状态。 |
| ToolLogic | 每个工具实现的 trait，接入 ToolBase：`build_bootstrap`、`emit_state`。 |
| SyncTool | `src-tauri/src/sync_tool.rs` 中的同步工具基座，扩展 ToolBase，为计时器/计数器/连发器提供分组规范化、热键重启、位置状态机与运行值同步。 |
| GlobalState | `AtomicBool` 运行门控。关闭时阻止共享热键回调，并通过生命周期注册表停止已注册模块。 |
| 区域选择（Region selection） | 在校准窗口选择识别区域或点击点。步骤与提交命令按工具区分。 |
| Session | 单次连发器激活生命周期：按下创建 session，松开停止。每个 session 在独立 OS worker 线程运行。 |
| 补齐（Compensation） | 连发器卡片触发奇数次时，补齐逻辑额外触发一次使总数为偶数（除非卡片启用了不追加补齐）。 |
| ColorWatch | 识别触发来源之一。支持区域平均颜色 `Average` 与单像素命中 `AnyPixel`。 |
| RegionWatch | 识别触发来源之一。截屏后对参考图像做归一化互相关（NCC）模板匹配。 |
| Theme | 战地控制台的 CSS 变量配色。内置黑红、暗橄榄琥珀、浅蓝红调，可添加自定义主题。 |
| UiWorld | 主窗口壳层偏好。`blackmark` 为默认夜航黑标，`console` 为战地控制台。 |
| Profile | 七项工具设置快照，包含 `morse`、`timer`、`counter`、`rapidfire`、`recognition`、`special_ops`、`practical_tools`。特勤处校准保存图片路径。指纹密码、息屏和主题独立保存。 |
| IDE gateway | 已移除的 Delta 模块遗留概念。旧文档中的引用不适用于当前代码库。 |

参见 [系统架构](./architecture.md)、[快照类型](../../src-tauri/src/profile/types.rs)、[识别触发](../features/recognition.md) 和 [主题引擎](../systems/theme-engine.md)。
