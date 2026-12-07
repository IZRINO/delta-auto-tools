# 配置系统

Profile 将七项工具设置保存为命名快照。切换时应用目标快照、更新工具状态，并重置计数器运行值。`settingsRevision` 拒绝旧页面写入，`reloadNonce` 使当前工具页重新加载配置。参见 [Profile 实现](../../src-tauri/src/profile/mod.rs)、[应用流程](../../src-tauri/src/profile/apply.rs) 和 [前端状态](../../src/hooks/use-profile.tsx)。

顶栏 Profile 切换器提供新增、复制、重命名、删除、导入、导出。当前激活配置不可删除。复制从当前工具设置创建并激活副本。导入单个 Profile JSON 生成新 ID、更新时间戳并加入列表。参见 [切换器](../../src/components/app/profile-switcher.tsx) 和 [Profile 命令](../../src-tauri/src/profile/mod.rs)。

## 用途

- `profile_settings.json` 中的 `ToolSettingsSnapshot` 包含 `morse`、`timer`、`counter`、`rapidfire`、`recognition`、`special_ops`、`practical_tools`。JSON 将后两项序列化为 `specialOps` 和 `practicalTools`。这些字段可省略，兼容旧快照。参见 [快照类型](../../src-tauri/src/profile/types.rs)。
- `specialOps` 包含账号业务状态。校准参考图只保存路径。指纹密码、息屏、主题独立保存。参见 [快照采集](../../src-tauri/src/profile/mod.rs)、[特勤处](../features/special-ops.md)、[息屏](../features/privacy-screen.md) 和 [主题引擎](theme-engine.md)。
- 特勤处运行中禁止切换。应用含 `specialOps` 的配置时自动暂停调度，取消联网利润查询。应用计数器快照时，将运行值重置为初始值并持久化。参见 [应用流程](../../src-tauri/src/profile/apply.rs) 和 [特勤处应用配置](../../src-tauri/src/special_ops/mod.rs#L1136)。

## 目录结构

```
src-tauri/src/profile/
├── mod.rs       # ProfileState、命令、命名、导入导出、active_profile_id
├── apply.rs     # 配置应用：停止会话、写工具 settings、reload、reset runs、窗口 reconcile
├── events.rs    # profile://changed 事件名常量
├── types.rs     # ToolSettingsSnapshot、Profile、ProfileSettings、ProfileBootstrap
└── settings.rs  # profile_settings.json 读写

src/hooks/
└── use-profile.tsx   # ProfileProvider：bootstrap 获取、事件监听、reloadNonce

src/components/app/
├── profile-switcher.tsx  # 顶栏配置切换下拉
├── profile-types.ts      # TS 类型
└── profile-utils.ts      # 工具函数 + 测试
```

## 关键抽象

| 抽象 | 路径 | 角色 |
|------|------|------|
| `ToolSettingsSnapshot` | [types.rs](../../src-tauri/src/profile/types.rs) | 七项工具设置快照 |
| `Profile` | `src-tauri/src/profile/types.rs` | `{ id, name, created_at, updated_at, snapshot }`，命名配置 |
| `ProfileSettings` | `src-tauri/src/profile/types.rs` | 持久化状态：`profiles`、`active_profile_id`、`next_profile_number` |
| `ProfileState` | `src-tauri/src/profile/mod.rs` | 运行时持有者：`Mutex<ProfileSettings>` + `apply_lock` 串行化 Profile 应用 |
| `SettingsCoordinator` | [settings.rs](../../src-tauri/src/settings.rs) | 串行化纳入 Profile 的工具保存和配置切换，校验 `settingsRevision` |
| `LatestSaveQueue` | `src/hooks/autosave-queue.ts` | 每个工具最多一个 in-flight save，等待区只保留最新 snapshot/version |
| `apply_snapshot_to_tools` | [apply.rs](../../src-tauri/src/profile/apply.rs) | 执行配置切换、应用工具状态并调度窗口刷新 |
| `emit_profile_changed` | `src-tauri/src/profile/mod.rs` | 写命令成功后 emit `profile://changed` 到 main 窗口 |
| `snapshot_current_settings` | `src-tauri/src/profile/mod.rs` | 从各工具内存 State 读取当前 settings |
| `ProfileProvider` | `src/hooks/use-profile.tsx` | React context：bootstrap、事件监听、`reloadNonce` |
| `reloadNonce` | `src/hooks/use-profile.tsx` | 切换 profile 后递增，`BlackmarkShell` 与 `ConsoleShell` 用作工具页容器 `key` 的组成部分 |

## 工作原理

### 应用流程

`profile_apply(id)` 的关键路径，纯 Rust 侧操作：

```mermaid
flowchart TD
    A["profile_apply(id)"] --> L["锁定 SettingsCoordinator"]
    L --> B["锁定 ProfileState，查找 snapshot，克隆，解锁"]
    B --> C["apply_snapshot_to_tools(snapshot)"]
    C --> W["检查特勤处运行状态，释放走查热键"]
    W --> D["停止连发器、计时器和计数器会话"]
    D --> E["保存并应用摩斯、计时器、计数器、连发器、识别触发快照"]
    E --> F["应用特勤处快照，暂停调度并取消利润查询"]
    F --> G["应用实用小工具快照，更新热键和窗口"]
    G --> H["调度计时器、计数器和连发器窗口刷新"]
    H --> I["保存激活配置 ID"]
    I --> J["递增 settingsRevision 后释放协调锁"]
```

### 前端重载机制

```mermaid
sequenceDiagram
    participant UI as ProfileSwitcher
    participant CTX as ProfileProvider
    participant RUST as profile_apply
    participant APP as BlackmarkShell / ConsoleShell
    UI->>CTX: switchProfile(id)
    CTX->>CTX: 同步阻止旧保存任务发送与重试
    CTX->>RUST: invoke("profile_apply", {id})
    RUST-->>CTX: Ok(())
    CTX->>CTX: setReloadNonce(n+1)
    CTX-->>APP: reloadNonce 变化
    APP->>APP: 工具页容器 key 包含 reloadNonce
    Note over APP: 卸载当前页（清定时器，使未发出保存失效）
    APP->>APP: 重新挂载（重新获取 bootstrap）
```

`reloadNonce` 是关键集成点：黑标壳 `BlackmarkShell` 与战地壳 `ConsoleShell` 的工具页容器 `key` 都包含该值。递增时 React 卸载当前页（清除 400ms autosave debounce 的 `setTimeout`），重新挂载新实例调用 `xxx_get_bootstrap` 加载新 profile 的 settings。

接入 `useBootstrapForm` 的工具页各持有一个 `LatestSaveQueue`。在途保存结束后，只提交排队中的最新版本。纳入 Profile 的设置保存与对应 overlay 提交携带 `settingsRevision`。参见 [共享表单](../../src/hooks/use-bootstrap-form.ts) 和 [保存队列](../../src/hooks/autosave-queue.ts)。

`SettingsCoordinator::with_revision` 在同一 guard 内校验 revision 并执行保存。Profile 切换通过 `with_profile_change` 使用同一 guard。切换成功或产生副作用后失败时均递增 revision。参见 [SettingsCoordinator](../../src-tauri/src/settings.rs)。

共享表单保存还绑定发起时的 Profile 身份与有效期。原生页面先等待 Profile 身份就绪，再加载工具表单。切换期间同步阻止旧请求发送与重试，不等待 React 下一次 render；切换成功后使旧会话失效。卸载后，排队请求不再发出，在途响应不再更新旧页面。陈旧 revision 只允许在同一 Profile 且任务仍有效时刷新重试一次，刷新返回的身份必须直接核验，不能拿另一个 Profile 的 revision 重发旧数据。A → B → A 同样不能复活 A 的旧请求。

Profile 事件没有操作来源字段，重命名、导入、删除也会发送同一种事件。因此，事件处理按实际激活 ID 变化触发重载，不能仅凭 revision 增加判定配置已重新应用；元数据更新须保留未保存编辑。本窗口主动重新应用相同 ID 时，由成功返回路径明确失效旧会话并重载。低 revision 的迟到 bootstrap 不回滚当前身份。

保存响应与用户编辑分别处理：任何新编辑，包括撤销回原值，都使旧响应失去替换表单的资格。若旧请求已成功落盘，仍更新保存基线，保留用户最新表单；两者不一致时自动补存最终值。例如 A → B 保存中 → 撤销为 A，B 的响应不会把界面改回 B，随后补存 A。

`profile_apply` 和 `profile_create_default` 串行执行：后端使用 `apply_lock` 防止并发切换互相覆盖；前端 `switchingProfileId` 在切换期间禁用 ProfileSwitcher 操作，避免启动装载期重复触发。

`timer`、`counter`、`rapidfire` 在状态切换后调度窗口刷新任务，失败写入工具日志。实用小工具应用设置时同时协调进度窗和提示窗。参见 [快照应用](../../src-tauri/src/profile/apply.rs) 和 [实用小工具配置应用](../../src-tauri/src/practical_tools/mod.rs#L74)。

切换过程写入 `profile` 日志，包含 `profile_id` 和 `elapsed_ms`，用于排查 state 切换耗时；窗口 reconcile 失败分别写入对应工具日志。

### 自动默认 profile

`profile_get_bootstrap` 首次调用时如 `profiles` 为空，会快照当前 settings 创建 `配置1` profile。`profile_create_default` 使用 `Default` 值创建工厂默认配置。

### 写命令 emit profile://changed

写命令（`save_current` / `create_default` / `apply` / `delete` / `rename` / `import`）执行成功后，调用 `emit_profile_changed(app, &build_bootstrap(&state))`，向 main 窗口 emit `profile://changed` 事件，payload 为最新 `ProfileBootstrap`。前端 `ProfileProvider` 监听该事件并刷新 bootstrap。`export` / `export_to_path` 只读，不 emit。

只读命令 `get_bootstrap` 不 emit，避免噪声事件。

事件名常量定义在 `events.rs`：`CHANGED = "profile://changed"`，与前端 `tauri-events.ts` 的 `PROFILE_EVENTS.changed` 一致。

### 名称预留

`reserve_config_name` 生成 `配置N`，其中 `N = max(next_profile_number, max_existing + 1, 1)`，跳过已存在的名称。

## 集成点

- `src-tauri/src/lib.rs`：`SettingsCoordinator` 与 `ProfileState` 在 `setup` 中共享同一个 `Arc`，Profile 命令注册到 `generate_handler![]`
- `src-tauri/src/profile/apply.rs`：`apply_snapshot_to_tools` 依赖各工具的 `pub(crate)` 函数（`normalize_settings`、`restart_hotkey_listeners`、`emit_state`、`stop_all`）；窗口刷新通过 `schedule_display_windows_reconcile_from_profile`、`schedule_counter_windows_reconcile_from_profile`、`schedule_overlay_window_reconcile_from_profile` 后台调度
- `src/components/app/blackmark-shell.tsx`、`src/components/app/console-shell.tsx`：使用包含 `reloadNonce` 的工具页容器 `key`
- [主题引擎](theme-engine.md)：显式不参与 profile 快照

## 修改入口

- 扩展快照字段时，同时检查 `ToolSettingsSnapshot`、`snapshot_current_settings`、`build_default_snapshot`、应用流程和旧快照兼容性。
- 修改自动命名：编辑 `reserve_config_name`
- 修改导入命名：编辑 `reserve_import_name`
- 修改重载触发：编辑 `ProfileProvider` 的切换失效逻辑，以及两套壳组件中的 `key` 用法

## 关键源文件

| 文件 | 用途 |
|------|------|
| `src-tauri/src/profile/mod.rs` | `ProfileState`、配置命令、命名和导入导出 |
| `src-tauri/src/profile/apply.rs` | 配置应用编排、各工具 `apply_*_settings`、窗口 reconcile 调度 |
| `src-tauri/src/profile/events.rs` | `profile://changed` 事件名常量 |
| `src-tauri/src/profile/types.rs` | `ToolSettingsSnapshot`、`Profile`、`ProfileSettings`、`ProfileBootstrap` |
| `src-tauri/src/profile/settings.rs` | `profile_settings.json` 读写 |
| `src/hooks/use-profile.tsx` | `ProfileProvider`：bootstrap、事件监听、`reloadNonce` |
| `src/components/app/profile-switcher.tsx` | 顶栏配置切换下拉 |
| `src/components/app/profile-utils.ts` | 工具函数 + 测试 |
