# 关于与更新

设置中的关于页显示构建版本、许可证、依赖致谢和更新状态，也可配置日志级别。桌面端通过三个命令和 `about://update-progress` 事件连接更新器。参见 [关于页实现](../../src/components/app/about-page.tsx) 和 [更新命令](../../src-tauri/src/about/mod.rs)。

## 用途

- 提供单一 bootstrap payload（`AboutBootstrap`），携带版本、标识符、许可证文本、仓库 URL 和硬编码依赖致谢列表
- 从 Rust 驱动官方 `tauri-plugin-updater` 的检查 -> 下载 -> 安装管线，通过 `about://update-progress` 流式推送进度
- 比较主、次、补丁版本及预发布标识。同一版本的正式版优先于 beta。
- 桌面端提供「打开 GitHub Release」，检查或安装失败时可从发布页手动安装。

## 目录结构

```
src-tauri/src/about/
├── mod.rs          # 命令、UpdateProgress 枚举、SemVer 辅助、依赖列表、错误分类
└── events.rs       # UPDATE_PROGRESS 事件名常量

src/components/app/
├── about-page.tsx     # AboutPanel（版本/更新/日志级别/许可证/致谢）
├── about-types.ts     # TS 类型
├── about-update.ts    # 测试版提示与无更新文案
├── about-deps.ts      # DEPENDENCIES 常量（前端回退，镜像 Rust 列表）
└── settings-page.tsx  # SettingsDialog：主题/配置/关于 Tab
```

## 关键抽象

| 抽象 | 路径 | 角色 |
|------|------|------|
| `AboutBootstrap` | `src-tauri/src/about/mod.rs` | 一次性 payload：name、version、identifier、license、dependencies 等 |
| `UpdateInfo` | `src-tauri/src/about/mod.rs` | `about_check_for_update` 的结果：`{ available, version?, notes?, pubDate? }` |
| `UpdateProgress` | `src-tauri/src/about/mod.rs` | 标签枚举（`#[serde(tag = "phase")]`），通过事件流式推送。阶段：checking、notAvailable、available、downloading、downloaded、installing、installed、error |
| `should_offer_update` | `src-tauri/src/about/mod.rs` | 比较 `version_rank(remote) > version_rank(current)` |
| `version_rank` | `src-tauri/src/about/mod.rs` | `(major, minor, patch, is_stable, pre_release_str)`，正式版高于同数值 beta |

## 工作原理

### 更新检查

`about_check_for_update` 使用 `tauri_plugin_updater::UpdaterExt` 查询 GitHub Releases 配置端点。获取更新后，Rust 用 `should_offer_update(current, remote)` 再检查版本顺序。参见 [更新检查实现](../../src-tauri/src/about/mod.rs#L228)。

### SemVer 比较

`version_rank` 依次按 `(major, minor, patch)`、是否正式版、预发布后缀比较。同一数值版本的多个预发布后缀按原始字符串字典序排列。参见 [比较函数](../../src-tauri/src/about/mod.rs#L207)。

- `0.17.0-beta.5` -> `(0, 17, 0, false, "beta.5")`
- `0.17.0` -> `(0, 17, 0, true, "")`

因 `true > false`，同数值正式版高于其 beta。三种结果：

| 当前 | 远程 | 提供更新？ | 原因 |
|------|------|-----------|------|
| `0.17.0-beta.5` | `0.17.0` | 是 | 正式版 > beta（同数值） |
| `0.17.0-beta.5` | `0.17.1` | 是 | 数值更高 |
| `0.17.0` | `0.17.0-beta.5` | 否 | 正式版不降级到 beta |
| `0.17.0` | `0.17.1` | 是 | 数值更高 |

### 下载与安装

`about_download_and_install` 是流式管线，在每个阶段向 `main` 窗口 emit `UpdateProgress`，再次调用 `should_offer_update`（防御性），然后 `update.download_and_install(progress_cb, on_done_cb)`。成功后 emit `Installed`，前端提示用户通过 `@tauri-apps/plugin-process` 的 `relaunch()` 重启。

### Beta 与正式版端点

测试版和正式版使用同一正式版端点 `/releases/latest/download/latest.json`。Beta 构建配置关闭更新器产物生成。关于页会在测试版显示手动安装说明，当前无更高正式版时显示「暂无正式版可升」。参见 [基础配置](../../src-tauri/tauri.conf.json)、[Beta 配置](../../src-tauri/tauri.beta.conf.json) 和 [更新文案](../../src/components/app/about-update.ts)。

### 错误分类

两个 helper 函数将更新器错误翻译为用户可读的中文：
- `classify_updater_error`：pubkey/签名错误 -> 「自动更新未配置签名密钥，请前往 GitHub Release 页面手动下载更新」
- `classify_check_error`：获取/release JSON/404 错误 -> 「暂无可用更新文件...」；网络/超时/DNS 错误 -> 「网络连接失败: ...」

## 集成点

- `src-tauri/src/lib.rs`：3 个命令注册到 `generate_handler![]`
- `src-tauri/tauri.conf.json` 的 `plugins.updater` 配置 GitHub 端点、`installMode: "passive"` 与 `pubkey`。
- `src/lib/tauri-events.ts`：`ABOUT_EVENTS.updateProgress` 集中事件名
- [日志系统](../systems/logging.md)：`AboutPanel` 还渲染日志级别单选组，调用 `log_get_level` / `log_set_level`

## 修改入口

- 新增依赖致谢：同时添加到 `built_in_dependencies()` 和 `about-deps.ts` 的 `DEPENDENCIES`，保持同步
- 修改更新端点/pubkey：编辑 `tauri.conf.json` 的 `plugins.updater`，通过 `scripts/setup-update-key.ps1` 重新生成密钥
- 新增 `UpdateProgress` 阶段：扩展枚举和前端 `UpdateProgress` 类型，在 `AboutPanel` 的状态切换中处理
- 版本比较由 `should_offer_update` 与 `version_rank` 实现，回归测试位于同一 Rust 模块。

## 版本与验证资料

本版为 `1.1.0`。源码基线含 45 个前端测试文件。其中 `about-update.test.ts` 验证更新提示，`about-deps.test.ts` 检查致谢条目的字段和名称重复。版本构建记录、统计口径和门禁命令见 [1.1.0 发布说明](../../docs/releases/v1.1.0.md)、[项目规模](../by-the-numbers.md) 和 [测试](../how-to-contribute/testing.md)。

相关文件为 [更新提示测试](../../src/components/app/about-update.test.ts) 和 [依赖致谢测试](../../src/components/app/about-deps.test.ts)。

## 关键源文件

| 文件 | 用途 |
|------|------|
| `src-tauri/src/about/mod.rs` | 命令、`AboutBootstrap`、`UpdateProgress`、SemVer 辅助、依赖列表、错误分类 |
| `src-tauri/src/about/events.rs` | `UPDATE_PROGRESS` 事件名常量 |
| `src/components/app/about-page.tsx` | `AboutPanel`（版本/更新/日志级别/许可证/致谢 UI） |
| `src/components/app/about-types.ts` | TS 类型 |
| `src/components/app/about-deps.ts` | `DEPENDENCIES` 常量（前端回退） |
| `src/components/app/settings-page.tsx` | `SettingsDialog`，关于 Tab 懒加载 `AboutPanel` |
