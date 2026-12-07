# 开发流程

## 分支与编码循环

1. 从 `master` 开发分支开始。
2. 按模式与约定调整实现和测试。[模式与约定](patterns-and-conventions.md)
3. 使用 `bun install --frozen-lockfile` 安装依赖。针对改动运行对应测试，合并前执行 `bun run check`。[测试](testing.md)
4. UI 可用 `bun run dev` 预览。涉及热键、IPC、窗口和截图时，在管理员 PowerShell 运行 `bun run tauri dev` 验证桌面链路。[开发配置](../../src-tauri/tauri.conf.json) · [Windows 清单](../../src-tauri/windows/app.manifest)

## Tauri command 检查清单

- 自定义 command 由 `#[tauri::command]` 和 `generate_handler![]` 注册。应用级 ACL 迁移应一次覆盖全部现有命令。给单个 command 建局部权限会让其他未列入 allow 的命令被拒绝。[命令注册](../../src-tauri/src/lib.rs) · [权限回归测试](../../src/lib/security-config.test.ts)
- 新增 Tauri core/plugin 前端 API 时，在实际调用窗口的 capability 中添加精确 `allow-*`。现有远程 WebView 的权限清单为空。[Capabilities](../reference/configuration.md#capabilities)

## Settings 变更

新增 settings 字段时，确认旧 JSON 缺失该字段时的默认值。IPC 字段采用 camelCase，前端类型和存在的表单转换随之更新。涉及热键或 watcher 的字段由对应 save/reload 路径重建运行态。Profile 快照内工具的持久化命令携带 `settingsRevision`。[模式与约定](patterns-and-conventions.md#bootstrapform-双状态)

## Commit 约定

- 提交说明使用中文。[仓库约定](../../AGENTS.md)
- 发布提交标题为 `发布 v<version>`，正文的 `变更：` 段列实际变化。[部署与发布](../deployment.md)

## 版本号同步

同步 `package.json`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json`，并检查 `src-tauri/Cargo.lock` 中本包版本是否变化。[版本编号](../deployment.md#版本编号)
