# 息屏

息屏用本机视觉遮罩覆盖 Windows 虚拟桌面。遮罩不抢焦点，键鼠可继续操作下方窗口。首次使用前需记录关闭快捷键。默认显示黑色，可选本机图片，图片路径与关闭快捷键保存到 `privacy_screen_settings.json`。参见 [息屏设置页](../../src/components/app/privacy-screen-page.tsx) 和 [Win32 实现](../../src-tauri/src/privacy_screen.rs)。

## 使用

1. 在息屏页记录关闭快捷键。快捷键已被占用时，打开遮罩会报错。
2. 按需选择图片或恢复默认黑色，点击「打开息屏」。
3. 按已记录的快捷键关闭。主屏工作区右下角显示关闭键提示。

息屏配置独立于 Profile。应用保存图片路径，移动或删除源图后需要重新选择。参见 [设置与绘制](../../src-tauri/src/privacy_screen.rs) 和 [配置系统](../systems/profile-system.md)。

## 窗口与截屏

遮罩在独立 Win32 线程创建并运行消息循环。窗口使用置顶、分层、透明输入与不激活样式，关闭键用 Win32 `RegisterHotKey` 注册。窗口创建时调用 `SetWindowDisplayAffinity` 设置 `WDA_EXCLUDEFROMCAPTURE`。设定失败时终止打开。参见 [窗口创建](../../src-tauri/src/privacy_screen.rs#L794)。

识别触发的截屏 helper 及复用该 helper 的实用小工具会检测息屏状态。息屏关闭时通过 `xcap` 取图，打开时通过 Windows Graphics Capture（WGC）取显示器帧并按识别区域裁切。WGC 利用 `WDA_EXCLUDEFROMCAPTURE` 从构图中排除遮罩。取帧失败时，该识别路径返回无图。其他使用独立截图实现的工具需按其调用链判断。参见 [截屏分支](../../src-tauri/src/recognition/watcher/capture.rs) 和 [WGC 实现](../../src-tauri/src/wgc_capture.rs)。

| 接口 | 说明 |
|---|---|
| `privacy_screen_get_bootstrap` | 读取设置、遮罩状态及图片预览 |
| `privacy_screen_save_settings` | 保存快捷键和图片路径 |
| `privacy_screen_show` / `privacy_screen_hide` | 打开或关闭遮罩 |
| `privacy-screen://state-changed` | 遮罩可见性变化 |

参见 [命令注册](../../src-tauri/src/lib.rs) 和 [透明叠加窗](../systems/overlay-windows.md)。
