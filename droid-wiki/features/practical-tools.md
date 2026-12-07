# 实用小工具

「实用小工具」包含自动全自动和爆破下包进度。编辑页在夜航黑标、战地控制台均可打开。实用小工具总开关及两项子功能默认关闭。运行时同时检查应用全局总开关、实用小工具总开关和子功能开关。参见 [模块入口](../../src-tauri/src/practical_tools/mod.rs) 和 [配置默认值](../../src-tauri/src/practical_tools/types.rs)。

## 自动全自动

1. 打开实用小工具总开关和「自动全自动」开关。
2. 框选全自动图标区域。按实际键位设置开火键和切枪键，默认开火键为鼠标左键，切枪键为 `1` 至 `5`。
3. 松开切枪键后，程序等待配置的识别延迟，再从所选区域取样，与内置图标比较。全自动图标达到匹配条件时由游戏处理开火，识别不到图标时在按住开火键期间模拟连续开火。
4. 按默认 `F6` 启用强制模拟，按第二次恢复识图判定。可调整切换键、识别延迟、匹配阈值、模拟起始延迟、按下时长、循环间隔。

模拟模式或强制模式启用时显示透明、置顶、点击穿透的提示窗。提示窗可调透明度及距屏幕右侧、底部的距离。识别不准时先复核框选区域、切枪键位与识别延迟。参见 [热键与悬浮提示](../../src-tauri/src/practical_tools/mod.rs)。

## 爆破下包进度

1. 打开实用小工具总开关和「爆破下包进度」开关。
2. 框选黑潮炸弹弹窗中的「已安装」三个字，或框选炸弹计时区域并设置识色目标、颜色容差。模板匹配或计时区域识色任一路命中均可启动。
3. 设置倒计时及预警提前量，调整进度条位置、宽高和透明度。默认总计 `30` 秒、提前 `5` 秒预警。「显示剩余时间」默认打开，在进度条中央显示剩余秒数。
4. 用「预览进度条」核对悬浮窗位置和样式，再进入游戏核对真实识别区域。

悬浮窗置顶并点击穿透，同一倒计时运行时不会重复触发。参见 [设置页](../../src/components/app/practical-tools-page.tsx)、[运行与悬浮窗](../../src-tauri/src/practical_tools/mod.rs)。

## 持久化与窗口

设置保存到 `practical_tools_settings.json`，同时纳入 Profile 的 `practicalTools` 字段。切换配置方案时应用该快照内的设置。参见 [配置系统](../systems/profile-system.md) 和 [快照类型](../../src-tauri/src/profile/types.rs)。

| 原生窗口 label | `?mode=` | 用途 |
|---|---|---|
| `practical-tools-auto-indicator` | `practical-tools-auto-indicator` | 模拟连发状态提示 |
| `practical-tools-bomb-progress` | `practical-tools-display` | 爆破下包进度条 |
| `practical-tools-region-selection` | `practical-tools-region` | 图标、安装提示和计时区域框选 |

参见 [窗口创建](../../src-tauri/src/practical_tools/mod.rs)、[前端模式](../../src/lib/overlay-windows.ts) 和 [透明叠加窗](../systems/overlay-windows.md)。
