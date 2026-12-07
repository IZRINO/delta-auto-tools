# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Delta Auto Tools 是面向《三角洲行动》玩家的 Windows 桌面工具，使用 Tauri 2、React 19、TypeScript、Vite、Bun 与 Rust。原生工具包括特勤处、摩斯密码、指纹密码、实用小工具、计时器、计数器、连发器、识别触发及息屏。识别触发支持快捷键单次或按住持续、多参考图区域匹配和多区域识色。截图和 NCC 通过全局 `Semaphore(2)` 调度到 `spawn_blocking`。重启 watcher 后，旧 generation 不再触发效果。前端另有攻略网站工作台。

## Commands

```bash
bun install                    # 安装前端依赖
bun run dev                    # Vite 前端开发服务器（端口 1420，strictPort）
bun run tauri dev              # 完整桌面开发（Vite + Tauri）
bun run build                  # tsc && vite build
bun run test                   # Vitest 前端单元测试
bun run test:coverage          # 全量前端覆盖率与阈值检查
bun run check                  # Windows 全量质量门禁
cargo check --manifest-path src-tauri/Cargo.toml   # Rust 编译检查
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml    # Rust 单元测试
```

运行单个前端测试：`bunx vitest run src/components/app/morse-utils.test.ts`
运行单个 Rust 测试：`cargo test --manifest-path src-tauri/Cargo.toml <test_name>`

## Source of Truth 优先级

1. `src-tauri/tauri.conf.json`
2. `package.json`
3. `src/` 和 `src-tauri/src/`

文档与代码不一致时以当前实现为准。

## Wiki 文档优先 (droid-wiki/)

`droid-wiki/` 覆盖架构、功能、底层系统、开发和发布。页数及顺序见 [Wiki 元数据](droid-wiki/.wiki-meta.json)。查找模块或约定时先读对应页面，再核对源码。

文档结构：

| 目录/文件 | 内容 |
|----------|------|
| `overview/` | 项目概览、系统架构、快速开始、术语表 |
| `features/` | 各功能模块详解（morse / fingerprint / timer / counter / rapidfire / recognition / strategy / about） |
| `systems/` | 底层系统（tool-base / sync-tool / hotkeys / key-suppressor / overlay-windows / global-state / logging / theme-engine / profile-system） |
| `how-to-contribute/` | 开发流程、测试、调试、模式与约定、工具链 |
| `reference/` | 配置项与依赖参考 |
| `deployment.md` | 部署与发布流程 |

入口：`droid-wiki/overview/index.md`。

<!-- CODEGRAPH_START -->
## CodeGraph

In repositories indexed by CodeGraph (a `.codegraph/` directory exists at the repo root), reach for it BEFORE grep/find or reading files when you need to understand or locate code:

- **MCP tool** (when available): `codegraph_explore` answers most code questions in one call — the relevant symbols' verbatim source plus the call paths between them, including dynamic-dispatch hops grep can't follow. Name a file or symbol in the query to read its current line-numbered source. If it's listed but deferred, load it by name via tool search.
- **Shell** (always works): `codegraph explore "<symbol names or question>"` prints the same output.

If there is no `.codegraph/` directory, skip CodeGraph entirely — indexing is the user's decision.

After modifying code, run `codegraph sync` to refresh the index — no need to sync after every small change, just before larger explorations.
<!-- CODEGRAPH_END -->

## AI 输出规范

### 事实标注（TAG）

事实声明必须标注来源标签，无标注的疾病/法规/引用/命名实体禁止出现：

- `[KNOWN]` 训练事实 · `[COMPUTED]` 计算 · `[INFERRED]` 推理 · `[COMMON]` 领域常识 · `[FRAME]` 符号框架（内部自洽 ≠ 现实映射） · `[GUESS]` 无依据

**FRAME→REALITY 禁令**：禁止将符号框架（占星、类型学等）翻译为现实世界断言（医学/法律/金融）而不标注翻译；结论留在源框架内。

**事后检验**：框架若不知结果就无法预测 → 标注 `[INFERRED, post-hoc]`，容纳性而非预测性。

### 置信度（CONFIDENCE）

- `HIGH` ≥80% · `MED` 50–80% · `LOW` 20–50% · `VERY LOW` <20% · `UNKNOWN`
- `[FRAME]` 现实映射和 `[GUESS]` 上限为 `LOW`。

### 不知原则

不确定时首行写「我不知道」，不掩盖、不捏造、不埋藏。

### 反谄媚（ANTI-SYCOPHANCY）

警惕信号：异常优雅、单一模式解释一切、无证据就同意、未授权权威给细节。应对：砍细节、加 `[GUESS]`、或「我不知道」。

### 引用与修正

禁止捏造引用。持立场因一致性时公开修正。末尾附 `[RULES I BROKE]: which, where, why.`。

### 豁免

执行类任务（写/改/调试代码、跑命令、文件操作）豁免 TAG 与 CONFIDENCE 标注；仅在事实陈述、诊断结论、外部建议时使用。

所有 AI 输出必须使用中文，技术术语保持英文原名。代码中的字符串、错误信息、UI 文案使用中文。Commit message 使用中文。

英文输出风格：砍冠词/填充词/客套/模糊。Fragment OK。短同义词优先（big not extensive, fix not "implement a solution for"）。缩写常见术语（DB/auth/config/req/res/fn/impl）。箭头表因果（X -> Y）。一字够用一字。技术术语保持原文。代码块不变。错误原样引用。

模式：`[thing] [action] [reason]. [next step].`

中文输出风格：砍虚词（的/了/着/过/其实/ basically/ just）、客套（当然/没问题/很高兴/不难看出）、冗余修饰（非常/十分/极其/大幅度）。短词优先（改→非重构，修→非修复，删→非移除）。缩写常见术语（DB/鉴权/配置/请求/响应/函数/实现）。箭头表因果（X → Y）。技术术语保留英文原名，不硬译（mutex 不写"互斥锁"，render 不写"渲染"，callback 不写"回调"——除非是中文已广泛接受的如死锁、竞态条件）。一句够用一句。代码块不变。错误原样引用。

模式：`[对象] [动作] [原因]。[下一步]。`

**Auto-Clarity Exception**：安全警告、不可逆操作确认、多步骤序列（片段顺序易误解）、用户要求澄清或重复问题时，暂时切回完整表述，完成后再恢复精简风格。

**Auto-Clarity Exception**：安全警告、不可逆操作确认、多步骤序列（片段顺序易误解）、用户要求澄清或重复问题时，暂时切回完整表述，完成后再恢复精简风格。

## Architecture

### 前端入口链路

`index.html` → `src/main.tsx` → `src/App.tsx`

`App.tsx` 通过 `useState<ToolId>` 切换工具页。叠加窗通过 `?mode=` 进入，模式以[窗口模式列表](src/lib/overlay-windows.ts#L1)为准。

### 页面组件模式

每个工具页遵循同一模式：

- **Bootstrap/FormData 双状态**：`bootstrap`（Rust 返回的不可变规范态）+ `form`（本地可编辑草稿），脏检测通过 `JSON.stringify`
  比较
- **Autosave**：表单变更后 debounce 400ms（`AUTOSAVE_DELAY_MS`）；`LatestSaveQueue` 保证每个工具最多一个 in-flight save，等待区只保留最新 snapshot；所有持久化工具配置的命令（含 position/region overlay commit）必须携带 Profile `settingsRevision`
- **Form↔Settings 转层**：`settingsToForm()`（int→string 供 Input）和 `parseSettingsForm()`（验证+string→int 供 Rust）
- 容器页（`morse-page.tsx` 等）负责状态编排，子组件只接收 props

### Tauri IPC 模式

- **Command 调用**：`invoke<XxxBootstrap>("tool_action", { params })`
- **事件监听**：`listen<XxxPayload>("tool://event-name", callback)`，事件名格式 `{tool}://{event}`。后端在
  `morse/events.rs`、`timer/events.rs`、`counter/events.rs`、`rapidfire/events.rs` 定义常量，前端通过
  `src/lib/tauri-events.ts` 的 `MORSE_EVENTS` / `TIMER_EVENTS` / `COUNTER_EVENTS` / `RAPIDFIRE_EVENTS` / `GLOBAL_EVENTS`
  和显式泛型 `subscribeTauriEvent<PayloadType>(EVENTS.xxx, handler)` 订阅，避免硬编码事件名和异步 cleanup 竞态。
- **运行态事件**：Timer/Counter/Rapidfire 的 `state-changed` 只用于 settings/结构变化；`runs-changed` 只携带运行态。工作台将 runs 与 Bootstrap/Form 分开存储，禁止 tick/count 触发表单转换。
- **原生 shell 检测**：`useNativeShell()` 检查 `__TAURI_INTERNALS__`，浏览器预览模式下禁用所有原生命令

Profile 配置保存及切换通过 `SettingsCoordinator` 校验 revision。`ToolSettingsSnapshot` 包含 `morse`、`timer`、`counter`、`rapidfire`、`recognition`、`specialOps`、`practicalTools`。指纹密码、息屏和主题独立保存。特勤处快照仅保存校准图片路径。[快照类型](src-tauri/src/profile/types.rs#L22) · [应用流程](src-tauri/src/profile/apply.rs#L22)

### 特勤处联网利润筛选

`special_ops` 的 `profitFilter` 保存全局开关、截止时间、规则与审计，子弹目标引用稳定的 `profitRuleId`。常规规则资格、查询 generation、查询节奏和 active round 目标在进程内保存。查询窗口从每日兑换时间持续到利润截止时间，节奏为立即、5 分钟、5 分钟、50 分钟。KKRB 整体失败时使用无 IPC 权限的 Moligod 隐藏 WebView 备用。截止后按 `cutoffState` 保存的账号与目标资格执行。[利润 gate](src-tauri/src/special_ops/mod.rs#L1497)

round 在资源启动前冻结并消费当前 generation 的资格。`consume_for_round` 将 `qualifiedRuleIds` 暂存到 `consumedRuleIds`。`rollback_failed_round_start` 回滚同一 generation，将资格原样放回并转 `WaitingNextQuery`，供瞬时启动故障后的重试使用。`end_active_round` 清理本轮资格。返回 `SpecialOpsBootstrap` 的写入命令同时返回当前 `ProfitRuntimeSnapshot`。

取消 ≠ 清空。`cancel_in_flight`（内部 `cancel_runtime`）bump generation + `notify_waiters` + 清节奏，但**保留** `qualifiedRuleIds` / `consumedRuleIds` / `currentSessionRuleIds` / `activeRoundTargets`，且 `ActiveRound` 相位不降级（降级会让 `rollback_failed_round_start` / `end_active_round` 匹配不到相位 -> 暂存资格永久悬空）。`invalidate`（内部 `reset_runtime`）才连当天资格一起清。默认用 `cancel_in_flight`：导航失败、人工判定、一键恢复、settings autosave、`set_paused` 双向、scheduler 暂停、资源释放、审计保存失败都只是让 in-flight 查询作废，「当天哪些规则达标」没有失效。`invalidate` 只留给身份真的没了：切 Profile、应用关闭、利润查询配置本身被改。`sync_window` 同构分流——换天 `reset_runtime(Disabled)`，仅 `settingsRevision` 前进只 `cancel_runtime`，`paused` 分支只取消并用 `!matches!(phase, Paused | ActiveRound)` 去重；`begin_query` / `begin_cutoff_query` 一致。`with_expected_revision_change` 让每次 settings 写入都 bump revision，把 revision 当身份变化 -> 任何 autosave / 人工判定 / 一键恢复都清资格 -> `profit_gate_for_round` 拿到 `Qualified(∅)` -> 利润 gate 下的子弹目标全被滤掉，达标也不提前兑换且无报错。`special_ops_save_settings` 必须用 `profit_query_identity_changed` 分流，只比较 `profitFilter.enabled` / `cutoffTime` / `rules` / `dailyExchangeTime` 四项查询输入；审计与 `cutoffState` 是查询产物，延迟、点击点、账号顺序与查询无关。达标必须**立刻**兑换：`build_round_plan_with_profit` 必须用带快照的 `build_schedule_with_profit_runtime`，`profit_gate_for_round` 的 `ProfitRuntimeSnapshot` 要经 `freeze_round_run` 透传到 planner。投影只在拿到 `qualifiedRuleIds` 时才把达标子弹提到「现在」；无快照会退到 `WaitingQuery` 排到 `cutoffAtMs` -> `is_due` 恒 false -> 空计划 -> `EMPTY_ROUND_PLAN_ERROR` 被 `is_transient_round_launch_error` 判成瞬时故障只 warn + `RetryAfter(30s)` -> poll（带快照）说该启动、freeze（无快照）算出空计划，每 30 秒对拆一次直到截止时间才兑换，全程无报错。

### 特勤处任务级人工判定

`AccountFailure.stationKind` / `ammoTargetId` 互斥定位失败任务，`AmmoTarget.lastFailure` 是子弹目标人工冻结的权威状态。制作异常继续阻断账号；子弹补齐、购买、确认或完成异常只冻结当前目标，账号保持 `Ready`。24 小时时间轴提供单项判定；`special_ops_confirm_station_state` / `special_ops_confirm_ammo_state` 只改对应任务，账号页 `special_ops_confirm_account_station_states` 继续原子覆盖四制作台和全部启用子弹。旧版无定位失败不得按错误文案推断目标。

单项判定入口不能只看 `TimelineTask.manualFailure`：`NavigationTimedOut` 只写 `ManualCheckRequired` 且两个定位字段均为空，制作台 `Uncertain` 或账号 `ManualCheckRequired` 也必须出现入口，只有 `NeedsManualLogin` / `LoginFailed` 退回账号页（前端 `timelineTaskAllowsInlineCorrection` 与后端 `account_blocks_task_correction` 同步）。选“正在制作”时剩余时间预填存量计时，留空或 0 表示继承 `finishesAtMs`，后端无可继承值才拒绝。任何清账号状态的路径都必须同时还原 `Uncertain` 制作台，否则它在调度与任务栏双重过滤下永久消失。`account_allows_manual_check` 必须是 `!matches!(status, Ready)`，覆盖全部非 `Ready`（含 `Uncertain` / `Isolated`）：前端对这两种状态同样渲染「已人工检查」，gate 漏掉就只拿到一句被顶部横幅吞掉的报错 -> 表现为「任务栏说去账号页处理，账号页点了没反应，只有一键恢复能救」。账号级动作（已人工检查 / 一键恢复）的失败必须渲染在按钮旁的 inline alert，页头横幅在账号列表滚动位置上看不见。`Isolated` 由子弹目标失败升级而来，清账号状态时必须同时清 `lastFailure.ammoTargetId` 指名的那个目标的 `lastFailure`（其他目标不动），否则账号回 `Ready` 却永远少跑一种子弹。`special_ops_restore_account_state` 一键恢复单账号或全部账号，并清当天 `lastSuccessDay` -> 目标回未兑换、可再次调度；重复兑换由流程内资格与库存检查分支兜底。两个一键恢复按钮常驻显示，无可恢复项时 disabled 并在 title 说明原因；前端 `accountRestorable` 必须与后端 `changed` 判定一致（含当天 `lastSuccessDay`），跨天判定用 `shanghaiDay` 对齐 Rust 固定 UTC+8 的 `local_day_and_minute`。

### 特勤处自动暂停与任务栏顺序

自动暂停原因写入 `SpecialOpsSettings.pausedReason`，页头展示该字段。`special_ops_set_paused` 更新手动暂停态时清除旧原因，`special_ops_save_settings` 沿用当前运行态。scheduler 晚醒判定使用 poll 成功返回的 `nowMs`。空计划、暂停中、总开关关闭、试运行未清理、revision 陈旧在 `is_transient_round_launch_error` 分流到 `RetryAfter(30s)`，其中空计划共用 `EMPTY_ROUND_PLAN_ERROR` 常量。

轮次转场关闭游戏失败记 warn 并继续。登录先按完整路径关闭游戏与 WeGame，WeGame 两轮后仍在则聚焦已有窗口。进程查询被拒时按文件名兜底，结束进程前尝试启用 `SeDebugPrivilege`。跨账号转场等待 15 秒。手动暂停路径先落盘，再尝试关闭游戏，失败记 `round.closeGame`。

`timelineTasks` 先投影已到期账号桶，再按时间投影未到期任务，未到期同时间以账号顺序为次键。轮次将交易行桶追加在全部非交易行桶之后。同账号相邻非交易行与交易行任务可共享会话。`FrozenRoundAccountKey = (String, i64, bool)` 的第三位区分交易行桶，避免同账号、同毫秒的两桶冻结配置互相覆盖。

交易行进入前已有到期制作就让位。首次购买前及后续循环通过 `latest_due_craft_at_ms()` 比对入口基线，仅让位给此后新到期的任务。让位点击 `game.specialOps`，同账号继续用当前会话。`market.backToEntry` 用于从军需处部门页退回大厅列表，执行条件以传入任务的子弹目标和限时商品周期字段为准。连续三页 `market.price` OCR 或截图失败时，到剩余到期任务队尾补偿一次。补偿仍失败写入 `PriceRecognitionFailed` 及 `priceRetryAtMs`，冷却一小时后窗口仍开即可重试。当天一键恢复清冷却并重开待处理状态，保留已购次数。

交易行任务栏显示 `已购买 N/M · <状态>`。`Completed` 或 `WindowClosed` 在完成配置次数后出栏。若将次数上调至未买满且交易时段仍打开，任务回栏。对窗口、冷却和次数的判断以 `market_purchase_due` 为准。

限时商品仅新周期或 `Pending` 可自动执行。未确认 `HighValue` 作为提醒保留在任务栏，提供「已查看高价值商品」按钮。账号人工校正面板 `CorrectionLimitedSupply` 也提供确认入口，并可用「重新检查」将当前 `cycleId` 对应结果复位到 `Pending`。`limitedSupply.researchDelayMs` 在进入研发部门后、`limited.ready` 采样前执行。就绪后先 `A → D` 复位。`compare_samples` 以滑动窗口检查相邻样本，要求区域、颜色和识图结果一致。

购买按钮识别用 `craft.purchase` / `ammo.purchase`，点击用 `craft.purchaseClick` / `ammo.purchaseClick`，并以对应识别区域作 `guardAnyOf` 守卫。点击路径共用 `click_target_key()`，冻结配置缺点击点时回落识别区域。制作购买使用 `click_unverified`，复用当前分支已确认的双采样结果。

### Overlay 窗口系统

两类机制：

1. **同窗口 overlay**（Morse 区域框选）：`?mode=overlay` → `RegionSelectionOverlay`，全屏透明拖拽框选，坐标通过
   `morse_overlay_submit_selection` 提交
2. **独立窗口 overlay**（Timer/Rapidfire 透明显示/位置设置）：各自有 display 和 position 两种模式，position 模式拖拽定位坐标提交

### Rust 后端模块

| 模块           | 路径                              | 职责                                                                                              |
|--------------|---------------------------------|-------------------------------------------------------------------------------------------------|
| tool_base    | `src-tauri/src/tool_base.rs`    | 工具模块共享泛型基座：ToolLogic trait、ToolState<T>、ToolStateInner<T>、get_bootstrap<T>                      |
| global_state | `src-tauri/src/global_state.rs` | 全局总开关（GlobalState）与 enabled-changed 事件                                                          |
| morse        | `src-tauri/src/morse/`          | 屏幕截取→二值化→轮廓检测→摩斯解码→自动输入；overlay 多步骤框选会话；MorseState = ToolState<MorseLogic>                      |
| fingerprint  | `src-tauri/src/fingerprint/`    | 名条 OCR 认人，失败回退图库匹配。九宫格计数定档，经 NCC 匹配档案指纹并按序点击。`FingerprintState = ToolState<FingerprintLogic>` |
| timer        | `src-tauri/src/timer/`          | 多计时器，250ms tick 循环，透明窗口；TimerState 包装 ToolState<TimerLogic>                                     |
| counter      | `src-tauri/src/counter/`        | 多计数器，透明窗口，运行态通过单 writer 线程 50ms latest-wins 合并持久化；CounterState 包装 ToolState<CounterLogic>          |
| rapidfire    | `src-tauri/src/rapidfire/`      | 按住触发键连发，每 session 独立 OS worker 线程，count 事件共享 60Hz budget；RapidfireState = ToolState<RapidfireLogic>  |
| recognition  | `src-tauri/src/recognition/`    | 快捷键单次/按住持续、多参考图区域匹配、多区域识色三种触发来源；执行音频、按键、点击效果                                      |
| special_ops  | `src-tauri/src/special_ops/`    | 特勤处多账号调度、校准、WeGame 登录、游戏内制作和军需处、交易行任务 |
| practical_tools | `src-tauri/src/practical_tools/` | 自动全自动及爆破下包进度 |
| privacy_screen | `src-tauri/src/privacy_screen.rs` · `src-tauri/src/wgc_capture.rs` | Win32 息屏遮罩与 WGC 透视截屏 |
| hotkeys      | `src-tauri/src/hotkeys.rs`      | 全局共享 willhook 键盘钩子，scope 注册，普通/hold 两种绑定，跨 scope 冲突检测（ConflictPolicy）                           |
| about        | `src-tauri/src/about/`          | 关于面板（版本/协议/依赖致谢）+ Tauri 官方更新器（check/download_and_install），进度事件 `about://update-progress`        |
| strategy     | `src/components/app/strategy-page.tsx` | 主窗口内嵌 `strategy-content` 子 WebView，不使用 Rust command 或 HTTP 抓取层                         |

新增应用命令注册到 `src-tauri/src/lib.rs` 的 `generate_handler![]`。新增 Tauri core 或 plugin 前端调用时，在对应窗口 capability 增加精确权限。`default.json` 用于主窗口，`overlays.json` 用于本地叠加窗。`strategy.json` 与 `special-ops-profit.json` 分别匹配攻略与利润查询 WebView，两者权限列表为空。应用命令 ACL 与 CSP 约束以 [AGENTS.md](AGENTS.md#tauri-command-注册)为准。

### 更新器（Tauri Updater）

项目通过 Rust `tauri-plugin-updater` 执行更新检查/安装，前端仅使用 `@tauri-apps/plugin-process` 执行 relaunch。

- `tauri.conf.json` 中 `plugins.updater` 配置了 GitHub Releases 端点与 `installMode: "passive"`；`pubkey` 字段需运行
  `scripts/setup-update-key.ps1` 生成密钥后填入
- 构建发布版前需设置 `$env:TAURI_SIGNING_PRIVATE_KEY`（私钥内容，非路径），可选 `$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD`
- `about` 模块封装了 `about_check_for_update`（检查）和 `about_download_and_install`（下载+安装+进度推送），前端通过
  `ABOUT_EVENTS.updateProgress` 监听进度
- `pubkey` 为空时更新器返回错误，前端降级为「打开 GitHub Release 页面」模式

## UI & Styling

### 视觉方向

当前 UI 迁移到 daisyUI token 体系。保留 Radix headless 组件的焦点管理、键盘导航、Portal 与无障碍行为；视觉层使用 daisyUI class、Tailwind CSS 和 `src/App.css` token。内置主题保留 `olive-amber`、`valentine`、`arctic-blue`，默认 `valentine`。

### 组件层

- **共享工业组件**（`src/components/app/app-ui.tsx`）：`AppPage`（12 列 Work Grid）、`MacroHeader`、`SignalTile`、`TacticalCard`、
  `SectionHeader`、`ControlTile`、`InlineControl`、`CardBody` 等。三个以上页面需要同一种结构时应先扩展共享组件。
- **基础组件**（`src/components/ui/`）：保留 Radix headless 行为能力，class 优先映射 daisyUI 组件语义，图标库使用 remixicon。Button 内图标必须
  `data-icon="inline-start"` / `"inline-end"`。
- **禁止新增**旧桌面/战术风格自定义 CSS 类。仅 daisyUI + Tailwind 工具类 + `src/App.css` 主题 token。

### Tailwind v4

CSS-first 方案，**不存在** `tailwind.config.js`。主题 token 在 `src/App.css` 的 `@theme inline` 中。全局 `--radius: 0`。

### CSS 变量（设计 token）

Carbon `#0C0C0B`、Slate `#171715`、Iron `#232320`、Chalk `#D8D4CC`、Zinc `#9A968E`、Dust `#6E6B65`、Seam `#2A2926`、Amber
`#E8A000`、Rust `#C85400`、Moss `#3F8A30`、Void `#050504`。

## Key Conventions

### Rust serde

所有对外序列化的 Rust 结构体**必须**使用 `#[serde(rename_all = "camelCase")]`。前端必须匹配。

### 热键冲突规则

- `ConflictPolicy` 枚举声明冲突策略：`Strict`（禁止跨 scope 复用）和 `AllowHold`（允许与其他 AllowHold 绑定复用同一按键，普通与 hold 均可；按下后全部触发）。
- `HotkeyRegistration` 和 `HoldRegistration` 均包含 `conflict_policy` 字段；`replace_scope` / `replace_hold_scope` / `replace_mixed_scope` 接收该参数。
- Timer / Counter / Morse / Fingerprint 普通 scope 与 Rapidfire / Recognition hold scope 允许同键共存（双方均使用 `ConflictPolicy::AllowHold`）；运行时先分发 hold Down/Up，再分发普通快捷键。Recognition 同一按键可同时绑定单次与持续卡片。
- Morse 与 Fingerprint 普通快捷键也可同键共存，按下后同时触发。
- 特勤处紧急停止/下一账号仍用 `Strict`，与任何其他 scope 冲突必须拒绝。录制热键时暂停对应 scope。

### Overlay 透明窗口约束

计时器/计数器/连发器透明窗口必须无边框、透明、置顶、点击穿透。位置设置窗口可保留校准靶风格。overlay 必须保持透明背景。

### 攻略网站约束

主窗口内嵌 `strategy-content` 子 WebView，不创建独立浏览器窗口，不使用 iframe/srcDoc。新增站点和刷新档位使用内联面板，不使用
Dialog/SelectContent 等浮层。不得隐藏 Left Index Rail。

## Version Release

### 版本号同步

版本号必须同步更新 `package.json`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json`。如 `src-tauri/Cargo.lock` 中的本包版本随
Cargo 解析更新，也应一并提交。

### 签名密钥（首次必须）

接入自动更新前需要先执行 `scripts/setup-update-key.ps1` 生成密钥对：

- 私钥保存到 `$HOME/.tauri/delta-auto-tools.key`（**不入库**）
- 公钥自动写入 `src-tauri/tauri.conf.json` 的 `plugins.updater.pubkey`（**公开字段，必须随代码发布**）
- 私钥用 `bunx --offline tauri signer generate` 生成

### 构建

每次更新版本号后必须运行带签名的桌面构建。**构建时必须设置 `TAURI_SIGNING_PRIVATE_KEY` 环境变量**（私钥内容或
`TAURI_SIGNING_PRIVATE_KEY_PATH` 指向私钥文件路径），否则不会生成 `.sig` 签名文件。推荐用 `scripts/build-release.ps1`
一键签名构建。

打包成功后必须检查以下产物存在：

- `src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe`
- `src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe.sig`

### 生成 latest.json

正式版构建成功后，用 `pwsh -File ./scripts/generate-latest-json.ps1` 生成 `src-tauri/target/release/bundle/latest.json`。脚本从当前版本的 `.exe.sig` 读取签名，更新器从正式版 Release 读取清单。参见[发布指南](droid-wiki/deployment.md#latestjson)。

### 发布 Commit

发布 commit 不能只写 `发布 v<version>`。Subject 使用 `发布 v<version>`，正文必须包含变更摘要，至少包含 `变更：` 段。变更项从本次实际 diff / Release notes 提炼，禁止泛泛"更新版本"。推荐格式：

```bash
git commit -m "发布 v<version>" -m "变更：
- ...
- ..."
```

### Tag

每次版本发布必须创建并推送对应 `v<version>` Tag：

```bash
git tag -a v<version> -m "发布 v<version>"
git push origin v<version>
```

### 网络与代理

GitHub 连接重置或超时时，确认本机代理地址，在当前 PowerShell 会话设置 `HTTP_PROXY`、`HTTPS_PROXY` 后重试。

### GitHub Release + 3 个资产上传

每次版本发布必须创建 GitHub Release，并**同时上传 3 个资产**（缺一不可）：

| 资产                                             | 作用                                   |
|------------------------------------------------|--------------------------------------|
| `delta-auto-tools_<version>_x64-setup.exe`     | NSIS 一键安装包                           |
| `delta-auto-tools_<version>_x64-setup.exe.sig` | NSIS 签名                              |
| **`latest.json`**                              | Tauri updater 静态端点文件（不传则应用内「检查更新」失败） |

```bash
# 新建 Release 并上传 3 个资产
gh release create v<version> \
  src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe \
  src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe.sig \
  src-tauri/target/release/bundle/latest.json \
  --repo IZRINO/delta-auto-tools --target master \
  --title "delta-auto-tools <version>" --notes "<发布说明>"

# Release 已存在时覆盖上传（同样 3 个资产）
gh release upload v<version> \
  src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe \
  src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe.sig \
  src-tauri/target/release/bundle/latest.json \
  --repo IZRINO/delta-auto-tools --clobber
```

### 验证

Release 发布后必须验证：

```bash
gh release view v<version> --repo IZRINO/delta-auto-tools \
  --json tagName,url,isDraft,isPrerelease,assets
```

确认非 draft、非 prerelease，且**全部 3 个资产**状态均为 `uploaded`。

### Beta / 预发布版本

Beta 版本用于快速向测试用户推送未正式发布的功能。**流程轻量，可随时发布**。

#### 版本号格式

Beta 版本号必须使用 **SemVer pre-release** 格式：`<major>.<minor>.<patch>-beta.<N>`

```
0.17.0-beta.1    ← 第 1 个 beta
0.17.0-beta.2    ← 第 2 个 beta（修复）
0.17.0           ← 正式发布（stable 通道自动检测到）
```

> **重要**：`0.17.0-beta.1 < 0.17.0`（SemVer 规则，pre-release 版本优先级低于对应正式版）。
> 本项目更新逻辑遵循 SemVer 全序比较（数值部分 + pre-release），因此：
> - `0.17.0-beta.5` → `0.17.0`：**提供更新**（同数值正式版 > beta，beta 升级到正式版）
> - `0.17.0-beta.5` → `0.17.1`：**提供更新**（数值 `0.17.1 > 0.17.0`）
> - `0.17.0` → `0.17.0-beta.5`：**不更新**（正式版不降级到同数值 beta）

#### 与正式版的关键差异

| 项目         | 正式版（stable）                | Beta 版                             |
|------------|---------------------------|-------------------------------------|
| 构建签名      | ✅ 必须（`TAURI_SIGNING_PRIVATE_KEY`） | ❌ 不需要（不生成 `.sig`）                  |
| 产物         | `.exe` + `.sig` + `latest.json` | 仅 `.exe`                            |
| GitHub Release | 默认                       | `--prerelease` 标记                    |
| 自动更新（beta→beta） | —                        | ❌ 不支持（无 beta 通道、无 `latest-beta.json`） |
| 自动更新（beta→stable） | —                        | ✅ 同数值正式版即可更新（如 `0.17.0-beta.5`→`0.17.0`）；数值更高也更新（如 `0.17.0-beta.5`→`0.17.1`） |

#### 自动更新机制

Beta 版本**不建立独立的 beta 更新通道**，不需要 `latest-beta.json`。Beta 应用内的「检查更新」走 stable 端点
（`/releases/latest/download/latest.json`），与正式版完全一致。因为 GitHub `/releases/latest` 只解析**非 prerelease**
的 Release，所以：

- 当前无更新时 → 显示"已是最新"
- 正式版 `0.17.0` 发布后 → beta `0.17.0-beta.5` 检测到 `0.17.0` 并提示更新（同数值正式版 > beta）→ 下载签名安装包 → 自动更新到正式版
- 正式版 `0.17.1` 发布后 → beta `0.17.0-beta.5` 检测到 `0.17.1` 并提示更新 → 下载签名安装包 → 自动更新到正式版

> **实现**：`src-tauri/src/about/mod.rs` 中的 `should_offer_update()` 函数按 SemVer 全序比较
> （`version_rank`：数值部分 + 是否正式版 + pre-release 字符串），同数值正式版严格高于对应 beta。
> 这覆盖了 `about_check_for_update` 和 `about_download_and_install` 两个命令。

#### Beta 发布完整流程

1. 同步更新版本号（三处：`package.json` / `Cargo.toml` / `tauri.conf.json`），版本号带 `-beta.N` 后缀
2. **无签名构建**：`bun run tauri build --config src-tauri/tauri.beta.conf.json`（关闭 updater artifact，不需要 `TAURI_SIGNING_PRIVATE_KEY`）
3. 检查产物：`src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe`
4. 提交 + Tag：`git commit` → `git tag -a v<version>` → `git push origin master v<version>`
5. 创建 **prerelease** Release 并上传 1 个资产：

```bash
gh release create v<version> \
  src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe \
  --repo IZRINO/delta-auto-tools --target master \
  --prerelease \
  --title "delta-auto-tools <version>" --notes "<beta 发布说明>"

# Release 已存在时覆盖上传
gh release upload v<version> \
  src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe \
  --repo IZRINO/delta-auto-tools --clobber
```

6. 验证：

```bash
gh release view v<version> --repo IZRINO/delta-auto-tools \
  --json tagName,url,isDraft,isPrerelease,assets
```

确认 `isPrerelease: true`，且 `.exe` 资产状态为 `uploaded`。

## Agent skills

### Issue tracker

Issues 使用 GitHub Issues，通过 `gh` CLI 读写。详见 `docs/agents/issue-tracker.md`。

> **Windows cmd 多行字符串截断**：`gh issue comment` / `gh release create` 等命令的 `--body` / `--notes` 参数在 Windows cmd.exe 中传递多行内容时会被截断为只发送第一行。**必须使用 `--body-file` / `--notes-file` 从文件读取**：先将内容写入临时文件（如 `temp/release-notes.md`），然后 `gh issue comment <number> --body-file temp/issue-reply.md` 或 `gh release create v<version> --notes-file temp/release-notes.md ...`。禁止在 cmd.exe 中直接用 `--body "多行内容"` 或 `--notes "多行内容"` 传多行字符串。

### Triage labels

使用五级分流标签：needs-triage / needs-info / ready-for-agent / ready-for-human / wontfix。详见
`docs/agents/triage-labels.md`。

### Domain docs

Single-context 布局：根目录 `CONTEXT.md` + `docs/adr/`。详见 `docs/agents/domain.md`。

## Repo-Specific Notes

- 使用 **Bun**，不要切换到 npm/pnpm/yarn
- 不存在 `tailwind.config.js`
- Vitest coverage 统计全部 `src/**/*.{ts,tsx}`；全局阈值为 lines 25.49%、statements 25.67%、functions 22.31%、branches 25.76%，`autosave-queue`、`tauri-listener`、`recognition-card-reducer` 的 lines 阈值为 90%
- `bun run check` 是本地与 Windows GitHub Actions 共用门禁，顺序执行 TypeScript、Vitest、coverage、Rust fmt、Clippy `-D warnings`、Rust tests
- `.agents/skills/`、`.claude/skills/`、`.factory/skills/` 三个目录镜像存储技能，内容逐字节一致，`skills-lock.json` 记录来源
- `README.md`、`AGENTS.md` 和 `CLAUDE.md` 需随重大功能变更一起更新
- 修改代码时，如果改动涉及 `droid-wiki/` 已记录的内容，必须同步更新对应 wiki 页面（改动工具模块行为→`features/<tool>.md`/`systems/<system>.md`；改动架构/约定→`overview/architecture.md`/`how-to-contribute/patterns-and-conventions.md`；改动配置/依赖→`reference/`；改动发布流程→`deployment.md`）；纯文案或纯重构无需更新
