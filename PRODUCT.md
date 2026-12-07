# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

面向在 Windows 上运行《三角洲行动》的玩家。特勤处按账号管理日常任务，实时辅助工具可单独启用。界面应同时支持首次校准和后续检查运行结果。

## Product Purpose

用 Windows 桌面应用执行特勤处日常任务，提供局内识别、计时、计数和输入辅助。特勤处将制作、子弹兑换、限时商品检查及交易行购买纳入调度。用户完成校准后通过「继续」启用，按时间轴及失败状态核对执行结果。[特勤处使用教程](docs/特勤处使用教程.md)

## Positioning

应用在本机保存配置、识别画面与调度任务。账号切换使用 WeGame 已记住的账号。联网功能包括攻略网站、正式版更新检查和可选的子弹利润筛选。[特勤处使用教程](docs/特勤处使用教程.md) · [攻略网站](droid-wiki/features/strategy.md) · [发布指南](droid-wiki/deployment.md)

## Operating Context

- Windows x64 桌面应用通过 `requireAdministrator` 启动，主窗口最小 `1280×800`。Web 技术栈运行在 Tauri WebView 中。[应用清单](src-tauri/windows/app.manifest#L11) · [窗口配置](src-tauri/tauri.conf.json#L12)
- 夜航黑标默认启用，使用底部 dock。战地控制台使用左侧 Index Rail，窄视口采用顶部选项卡。设置可切换壳层。[壳层入口](src/App.tsx#L331) · [战地布局](src/components/app/console-shell.tsx#L66)
- 显示、校准和运行提示窗口由 `?mode=` 进入。[窗口模式](src/lib/overlay-windows.ts#L1)
- 应用启动时特勤处处于暂停状态。点击「继续」并通过前置检查后启用调度。[特勤处使用教程](docs/特勤处使用教程.md#11-暂停继续与紧急停止)
- 正式版附带 minisign 签名与 Tauri updater 的 `latest.json`。Beta 安装包使用关闭 updater 构件生成的配置。[正式版配置](src-tauri/tauri.conf.json#L28) · [Beta 配置](src-tauri/tauri.beta.conf.json)

## Capabilities and Constraints

- 导航分为收藏、局内辅助、工作台、三角洲四组。局内辅助包括计时器、计数器、连发器，工作台包括攻略、识别触发、息屏，三角洲包括特勤处、摩斯密码、指纹密码、实用小工具。[导航定义](src/components/app/tool-nav.ts#L1)
- 指纹密码先用名条 OCR 认人，失败时回退到本地图库匹配，再根据九宫格档位匹配指纹并按序点击。指纹和摩斯分别提供独立总开关。[指纹识别流程](src-tauri/src/fingerprint/pipeline.rs) · [发布说明](docs/releases/v1.1.0.md#摩斯密码与指纹密码)
- 实用小工具包含「自动全自动」与「爆破下包进度」，两项均可单独启用。前者可用默认 `F6` 切换强制模拟连发，后者显示透明倒计时进度条。[实用小工具设置](src-tauri/src/practical_tools/types.rs) · [模块说明](droid-wiki/features/practical-tools.md)
- 息屏使用独立线程的 Win32 原生遮罩。遮罩打开时，受支持的截图路径切换到 WGC 获取下方画面。[息屏实现](src-tauri/src/privacy_screen.rs) · [WGC 实现](src-tauri/src/wgc_capture.rs)
- 本地 JSON 配置与 Profile 快照支持切换、复制、删除及单配置导入导出。快照包含 `morse`、`timer`、`counter`、`rapidfire`、`recognition`、`specialOps`、`practicalTools`。工具配置写入使用 `settingsRevision` 校验。[快照字段](src-tauri/src/profile/types.rs#L22) · [快照应用](src-tauri/src/profile/apply.rs#L22)
- 特勤处读取 WeGame 已记住的账号列表，并通过剪贴板核对 QQ 号。工具不会保存或输入 QQ 密码。[账号列表识别](src-tauri/src/special_ops/remembered_account.rs)
- 主窗口、本地叠加窗、攻略子 WebView 和 Moligod 查询窗口拥有独立 capability。两个远程 WebView 的权限列表为空。[权限声明](src-tauri/capabilities)

## Brand Commitments

- 窗口标题为「三角洲行动工具」，英文项目名为 Delta Auto Tools，应用标识符为 `org.izrino.delta-auto-tools`。[应用配置](src-tauri/tauri.conf.json) · [README](README.md)
- 界面与帮助文案使用简体中文，技术术语保留英文原名。
- 夜航黑标和战地控制台分别使用各自的视觉布局。战地控制台使用 daisyUI 5、Tailwind CSS 4 与 Radix UI headless 能力，内置黑红、暗橄榄琥珀、浅蓝红调三套配色，默认黑红 `valentine`。[设计规范](DESIGN.md) · [主题定义](src-tauri/src/theme/builtins.rs)
- 战地图标使用 Remix Icon，黑标 dock 使用自制 SVG。[战地布局](src/components/app/console-shell.tsx) · [黑标壳层](src/components/app/blackmark-shell.tsx)

## Evidence on Hand

- 当前版本为 `1.1.0`。[前端清单](package.json#L4) · [Rust 清单](src-tauri/Cargo.toml#L3) · [Tauri 配置](src-tauri/tauri.conf.json#L4)
- 产品操作以使用教程及仓库 Wiki 为参照。旧三角洲 API 术语保留在归档。[功能索引](droid-wiki/features/index.md) · [历史术语](CONTEXT.md)
- 全量质量门禁为 `bun run check`，发布页单独记录 `v1.1.0` 的通过项和 Clippy 失败。[门禁脚本](scripts/check.ps1) · [发布验证](docs/releases/v1.1.0.md#验证结果)

## Product Principles

1. 在本地保存工具配置。将联网查询与本地识别、调度分开。
2. 保持显示用 overlay 无边框、置顶、透明且支持点击穿透。
3. 经过前置检查再自动调度，保留时间轴、失败步骤与必要的人工校正入口。
4. 让单个局内工具可独立配置和使用。

## Accessibility & Inclusion

- 保留 Radix UI headless 组件的焦点管理、键盘导航与 Portal 行为。
- 保持两套壳层的「跳到主内容」链接与可聚焦主区域。[夜航黑标](src/components/app/blackmark-shell.tsx#L32) · [战地控制台](src/components/app/console-shell.tsx#L71)
- 为控件设置可访问名称，用文字与颜色共同表达失败、选中和开关状态。
