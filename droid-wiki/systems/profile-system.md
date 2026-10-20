# 配置系统

多配置 Profile 系统（`src-tauri/src/profile/` + `src/hooks/use-profile.tsx` + `src/components/app/profile-*.tsx`）允许用户将既有工具与特勤处 settings 快照为命名配置并在运行时切换。切换 profile 时写入既有工具和特勤处 settings JSON 文件到磁盘，重载各工具内存状态（复用各工具的 `pub(crate)` 热键/窗口/emit 函数），重置计数器运行值；特勤处 scheduler 强制暂停并取消利润查询。写命令执行成功后 emit `profile://changed` 事件到 main 窗口，前端 `ProfileProvider` 监听该事件刷新 bootstrap。`ProfileBootstrap.settingsRevision` 随 Profile 切换递增；旧页面继续提交旧 revision 时，后端在写盘前拒绝。前端使用 `reloadNonce` 强制重挂载当前工具页，清除待处理的 autosave 定时器并重新获取配置。

顶栏 Profile 切换器提供新增、复制、重命名、删除、导入、导出入口。删除当前激活 Profile 会被拒绝；复制沿用当前运行态快照创建新 Profile 并切换到副本；导入/导出只处理单个 Profile JSON，导入时生成新 ID、刷新时间戳并加入列表，不自动切换当前运行态。

## 用途

- 将既有工具与特勤处的当前内存 settings 快照为单个 `Profile`，存储在 `profile_settings.json`；字段 `specialOps` 缺失时兼容旧 Profile
- 应用 profile 时先关闭多账号制作台更改并清掉 `special-ops-next-account` 热键，再写入各工具 settings 文件到磁盘并重载运行时状态而无需重启应用；否则走查「下一账号」与目标 Profile 识别热键撞键会在半截写盘后失败，重启再被 `start_runtime` 的 `?` 打死。特勤处运行中拒绝切换，应用成功后保持暂停，settings 使用 `.{name}.{pid}.{seq}.tmp` 唯一临时文件并串行替换目标 JSON，避免并发冲突或进程中断留下半截配置
- 切换时重置计数器运行值为目标 profile 的 `start_value` 并持久化 `counter_state.json`
- 主题独立于 profile，不打包进快照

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
| `ToolSettingsSnapshot` | `src-tauri/src/profile/types.rs` | 5 工具快照：`{ morse, timer, counter, rapidfire, recognition }` |
| `Profile` | `src-tauri/src/profile/types.rs` | `{ id, name, created_at, updated_at, snapshot }`，命名配置 |
| `ProfileSettings` | `src-tauri/src/profile/types.rs` | 持久化状态：`profiles`、`active_profile_id`、`next_profile_number` |
| `ProfileState` | `src-tauri/src/profile/mod.rs` | 运行时持有者：`Mutex<ProfileSettings>` + `apply_lock` 串行化 Profile 应用 |
| `SettingsCoordinator` | `src-tauri/src/settings.rs` | 同一 guard 串行化既有工具与特勤处保存及 Profile 切换，并校验 `settingsRevision` |
| `LatestSaveQueue` | `src/hooks/autosave-queue.ts` | 每个工具最多一个 in-flight save，等待区只保留最新 snapshot/version |
| `apply_snapshot_to_tools` | `src-tauri/src/profile/apply.rs` | 配置应用入口：先关掉走查热键 -> 停止会话 -> 校验并写既有工具与特勤处配置 -> 重载各工具 -> 重置计数器 -> 特勤处强制暂停并取消利润查询 -> 调度窗口刷新 |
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
    C --> W["0. 关闭多账号制作台更改并清 special-ops-next-account 热键"]
    W --> D["1. 停止所有会话：rapidfire/timer/counter stop_all"]
    D --> E["2. 写既有工具与特勤处 settings 文件到磁盘"]
    E --> F["3. 逐工具重载内存状态"]
    F --> F1["morse: normalize → restart_hotkey → swap"]
    F --> F2["timer: normalize → restart_hotkey → swap → emit_state"]
    F --> F3["counter: normalize → restart_hotkey → swap → emit_state"]
    F --> F4["rapidfire: normalize → restart_hotkey(force) → swap → emit_state"]
    F --> F5["recognition: normalize → swap → restart_hotkey → restart_watchers → emit_state"]
    F1 & F2 & F3 & F4 & F5 --> G["4. counter 重置运行值为 start_value + 持久化"]
    G --> H["5. 调度 timer/counter/rapidfire 透明窗口 reconcile"]
    H --> I["6. 更新 active_profile_id，保存 profile_settings.json"]
    I --> J["7. settingsRevision + 1，释放 coordinator"]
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

每个工具页的 `useBootstrapForm` 持有独立 `LatestSaveQueue`。保存进行中出现多次编辑时，中间 snapshot 被覆盖，只在当前请求结束后提交最新 snapshot；当前保存失败也不会阻断最新 snapshot。每个请求同时快照 `ProfileBootstrap.settingsRevision`；position/region overlay commit 也携带该窗口初始化时取得的 revision。后端 `SettingsCoordinator::with_revision` 在同一 guard 内完成磁盘写入、工具 runtime 更新和 active Profile snapshot 更新。Profile 切换通过 `with_profile_change` 使用同一 guard，成功后递增 revision；若切换已产生副作用后失败，同样递增 revision，防止旧页面覆盖部分应用后的现场。

共享表单保存还绑定发起时的 Profile 身份与有效期。原生页面先等待 Profile 身份就绪，再加载工具表单。切换期间同步阻止旧请求发送与重试，不等待 React 下一次 render；切换成功后使旧会话失效。卸载后，排队请求不再发出，在途响应不再更新旧页面。陈旧 revision 只允许在同一 Profile 且任务仍有效时刷新重试一次，刷新返回的身份必须直接核验，不能拿另一个 Profile 的 revision 重发旧数据。A → B → A 同样不能复活 A 的旧请求。

Profile 事件没有操作来源字段，重命名、导入、删除也会发送同一种事件。因此，事件处理按实际激活 ID 变化触发重载，不能仅凭 revision 增加判定配置已重新应用；元数据更新须保留未保存编辑。本窗口主动重新应用相同 ID 时，由成功返回路径明确失效旧会话并重载。低 revision 的迟到 bootstrap 不回滚当前身份。

保存响应与用户编辑分别处理：任何新编辑，包括撤销回原值，都使旧响应失去替换表单的资格。若旧请求已成功落盘，仍更新保存基线，保留用户最新表单；两者不一致时自动补存最终值。例如 A → B 保存中 → 撤销为 A，B 的响应不会把界面改回 B，随后补存 A。

`profile_apply` 和 `profile_create_default` 串行执行：后端使用 `apply_lock` 防止并发切换互相覆盖；前端 `switchingProfileId` 在切换期间禁用 ProfileSwitcher 操作，避免启动装载期重复触发。

Profile state 切换阶段只写文件、换内存状态、重启热键/watchers、emit 状态，不直接创建或更新透明窗口。`timer`、`counter`、`rapidfire` 的窗口刷新在 state 切换后通过 async task 调度；刷新失败只写日志，不回滚已切换的 Profile。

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

- 新增第 6 个工具到快照：在 `types.rs` 的 `ToolSettingsSnapshot` 添加字段（`#[serde(default)]`），更新 `snapshot_current_settings` 和 `build_default_snapshot`，在 `apply.rs` 添加 `apply_*_settings` 函数
- 修改自动命名：编辑 `reserve_config_name`
- 修改导入命名：编辑 `reserve_import_name`
- 修改重载触发：编辑 `ProfileProvider` 的切换失效逻辑，以及两套壳组件中的 `key` 用法

## 关键源文件

| 文件 | 用途 |
|------|------|
| `src-tauri/src/profile/mod.rs` | `ProfileState`、6 个命令、命名/导入导出、`emit_profile_changed` |
| `src-tauri/src/profile/apply.rs` | 配置应用编排、各工具 `apply_*_settings`、窗口 reconcile 调度 |
| `src-tauri/src/profile/events.rs` | `profile://changed` 事件名常量 |
| `src-tauri/src/profile/types.rs` | `ToolSettingsSnapshot`、`Profile`、`ProfileSettings`、`ProfileBootstrap` |
| `src-tauri/src/profile/settings.rs` | `profile_settings.json` 读写 |
| `src/hooks/use-profile.tsx` | `ProfileProvider`：bootstrap、事件监听、`reloadNonce` |
| `src/components/app/profile-switcher.tsx` | 顶栏配置切换下拉 |
| `src/components/app/profile-utils.ts` | 工具函数 + 测试 |

特勤处 `SpecialOpsSettings` 同时写入独立 `special_ops_settings.json` 与 Profile `specialOps` 快照。限时商品周期结果、交易行当日完成次数属于账号运行态，随快照保存；试运行结果保持内存态。Profile 不复制校准图片本体，仅保存参考图片路径。
