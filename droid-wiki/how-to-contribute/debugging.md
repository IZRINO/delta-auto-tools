# 调试

## 日志文件

日志文件为 `delta-{yyyyMMdd}.log`。目录按可执行文件相邻的 `logs/`、Tauri `app_local_data_dir` 中的 `logs/`、当前工作目录下的 `logs/` 顺序选用。Rust 和 WebView 日志写入同一文件。日志行包含时间戳、级别、来源、位置、trace ID、session ID、消息和可选结构化字段。[日志目录](../../src-tauri/src/logging/writer.rs) · [行格式](../../src-tauri/src/logging/format.rs)

使用 `log_get_session_id` 获取本次进程的 6 字符 session ID，按该 ID 筛选日志。[会话 ID](../../src-tauri/src/logging/mod.rs)

### 调整日志级别

`log_set_level` 保存全局级别及按模块覆盖到 `log_settings.json`。[日志设置](../../src-tauri/src/logging/mod.rs)

### 前端 console 劫持

生产前端包装 `console.log`、`console.warn` 与 `console.error`，并在桌面应用中通过 `log_write_frontend` 转发。桌面开发模式可调用 `log.*` 主动记录。[日志初始化](../../src/main.tsx) · [前端日志](../../src/lib/logging.ts)

## 常见问题

### 热键不触发

1. 检查全局总开关和工具自己的开关。[全局总开关](../systems/global-state.md)
2. 查看工具页的错误和 bootstrap `hotkeyError`，区分注册失败与按键冲突。[热键系统](../systems/hotkeys.md)
3. 若一组热键均失效，查看日志中的钩子安装或 scope 注册错误。

### 透明窗口不可见

1. 检查工具和对应显示开关。
2. 按窗口 label 查找创建、隐藏与关闭记录。[叠加窗口](../systems/overlay-windows.md)
3. 打开位置设置，检查窗口位置是否仍在当前屏幕内。

### Autosave 覆盖

查看保存前后的 Profile 身份、`settingsRevision` 与表单版本。Profile 切换和页面卸载会使旧保存任务失效。复现时记录切换、编辑、撤销与保存响应的先后顺序。[表单同步](../../src/hooks/use-bootstrap-form.ts) · [保存队列](../../src/hooks/autosave-queue.ts)

### Serde 大小写不匹配

字段为 `undefined` 时，对比 Rust 序列化输出与 TypeScript 类型，检查 IPC 字段名及默认值。[Serde 约定](patterns-and-conventions.md#rust-serde)

### Mutex 中毒

Mutex 中毒时，相关命令可能返回「状态已损坏」。保留本次日志，查找此前的 panic，再重启应用。[工具状态锁](../../src-tauri/src/tool_base.rs)

## Tauri 开发工具

合并前使用 `bun run check` 复核。窗口和原生输入问题需要在管理员 PowerShell 运行 `bun run tauri dev` 复现。[开发流程](development-workflow.md) · [测试](testing.md)
