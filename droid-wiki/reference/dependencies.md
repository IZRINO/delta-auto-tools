# 依赖

下表记录 manifest 中声明的版本或范围。解析版本见 [Cargo.lock](../../src-tauri/Cargo.lock) 和 [bun.lock](../../bun.lock)。许可和资源来源见 [第三方声明](../../THIRD_PARTY_NOTICES.md)。

## Rust 依赖

依赖与 feature 声明见 [Cargo.toml](../../src-tauri/Cargo.toml)。

### 核心框架

| Crate | 版本 | 用途 |
|-------|------|------|
| `tauri` | 2.11.5 | 桌面应用框架（`unstable` feature） |
| `tauri-plugin-dialog` | 2 | 文件/消息对话框 |
| `tauri-plugin-opener` | 2.5.4 | 在系统应用中打开 URL/文件 |
| `tauri-plugin-window-state` | 2.4.1 | 持久化窗口状态 |
| `tauri-plugin-updater` | 2 | 通过 GitHub Releases 自动更新 |
| `tauri-plugin-process` | 2 | 进程控制（更新后重启） |
| `tauri-build` | 2.6.3 | Tauri 构建脚本依赖 |

### 原生自动化

| Crate | 版本 | 用途 |
|-------|------|------|
| `willhook` | 0.6.3 | 全局键盘钩子（WH_KEYBOARD_LL） |
| `xcap` | 0.9.8 | 屏幕截取与显示器枚举 |
| `enigo` | 0.6.1 | 模拟鼠标与键盘输入 |
| `rodio` | 0.20 | 音频播放 |
| `image` | 0.25.10 | 图像处理（模板匹配、颜色采样） |
| `crossbeam-channel` | 0.5 | 按键抑制器事件转发通道 |

### 异步与序列化

| Crate | 版本 | 用途 |
|-------|------|------|
| `tokio` | 1.53.1 | 异步运行时（macros、rt-multi-thread、sync、time） |
| `serde` | 1.0.229 | 序列化（derive） |
| `serde_json` | 1.0.151 | JSON 处理 |
| `thiserror` | 2.0.20 | 错误派生宏 |
| `chrono` | 0.4 | 日期/时间（含 serde） |
| `url` | 2.5.8 | URL 解析 |
| `reqwest` | 0.13.4 | HTTP 客户端（`json`、`rustls`） |
| `uuid` | 1.25.0 | UUID v4，例如指纹图库自定义条目 ID |

### 系统

| Crate | 版本 | 用途 |
|-------|------|------|
| `windows-sys` | 0.61 | Win32 窗口、输入、进程、GDI 等底层 API |
| `windows` | 0.61.3 | Windows Graphics Capture、Direct3D、Windows.Media.Ocr 等 API |

### 开发

| Crate | 版本 | 用途 |
|-------|------|------|
| `tempfile` | 3.27.0 | 声明在常规依赖中，测试使用临时目录隔离文件 |
| `tauri` / `tokio` | 2.11.5 / 1.53.1 | 测试依赖额外启用 `test` / `test-util` feature |

## 前端依赖

依赖与脚本声明见 [package.json](../../package.json)。

### 核心

| 包 | 版本 | 用途 |
|----|------|------|
| `react` | 19.2.8 | UI 库 |
| `react-dom` | 19.2.8 | React DOM 渲染器 |
| `@tauri-apps/api` | 2.11.1 | Tauri 前端 API（invoke、events） |
| `@tauri-apps/plugin-process` | ^2.3.1 | 进程控制（重启） |
| `@tauri-apps/plugin-dialog` | ^2.7.2 | 对话框 |
| `@tauri-apps/plugin-opener` | 2.5.4 | 打开外部 URL |

### UI

| 包 | 版本 | 用途 |
|----|------|------|
| `radix-ui` | 1.6.7 | headless 交互组件，保留焦点管理、键盘导航、Portal 与无障碍行为 |
| `daisyui` | ^5.7.21 | 基础组件视觉 class 与主题 token 体系 |
| `@remixicon/react` | ^4.9.0 | 图标库 |
| `class-variance-authority` | ^0.7.1 | 变体样式 |
| `clsx` | ^2.1.1 | class 合并 |
| `tailwind-merge` | 3.6.0 | Tailwind class 去重 |
| `sonner` | ^2.0.8 | Toast 通知 |
| `@fontsource-variable/inter` | ^5.3.0 | 夜航黑标字体 |
| `@fontsource-variable/jetbrains-mono` | ^5.3.0 | 等宽字体 |
| `chromakit-react` | ^0.1.16 | 主题颜色选择控件 |
| `culori` | ^4.0.2 | 颜色解析及 OKLCH 转换 |
| `tw-animate-css` | ^1.4.0 | Tailwind 动画工具样式 |

### 构建与测试

| 包 | 版本 | 用途 |
|----|------|------|
| `vite` | 8.2.2 | 构建工具 |
| `@vitejs/plugin-react` | 6.1.0 | React 插件 |
| `tailwindcss` | 4.3.3 | CSS 框架（v4，CSS-first） |
| `@tailwindcss/vite` | 4.3.3 | Tailwind Vite 插件 |
| `@tauri-apps/cli` | ^2.11.4 | Tauri 开发与安装包构建 |
| `typescript` | ~6.0.3 | 类型检查 |
| `@types/react` | 19.2.18 | React 类型声明 |
| `@types/react-dom` | 19.2.5 | React DOM 类型声明 |
| `vitest` | 4.1.11 | 测试运行器 |
| `@vitest/coverage-v8` | 4.1.11 | 测试覆盖率 |
| `linkedom` | ^0.18.13 | 测试与文档脚本中的 DOM 解析 |
| `css-select` / `css-tree` | 7.0.0 / 3.2.1 | CSS selector 查询与 CSS 解析 |
| `domutils` / `htmlparser2` | 4.0.2 / 12.0.0 | DOM 工具与 HTML 解析 |

## 依赖说明

安装依赖使用 `bun install --frozen-lockfile`。质量门禁和工具版本见 [工具链](../how-to-contribute/tooling.md)。
