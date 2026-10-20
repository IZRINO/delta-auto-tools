# 项目审计报告

审计日期：2026-10-20（北京时间）

阅读说明：结论与第一至八节保留修复前的审计快照；本轮功能修复及最新验证结果见第九节。

## 结论

项目可以在保留现有功能的前提下精简，但应先处理配置误写和调度状态错误。本次确认六项功能缺陷：三项涉及前端保存与配置切换，三项涉及特勤处调度。现有测试全部通过，但严格静态检查失败，且现有测试没有覆盖这些跨组件、跨状态的触发组合。

可精简代码候选约七百行，另有四项无直接用途的开发依赖声明；这是维护面缩减，不等于运行速度或安装包体积按比例改善。依赖有升级空间，优先处理安全补丁和兼容版本，暂不把主版本升级混进清理工作。

初始审计阶段仅生成报告，未修改功能源码、依赖声明、锁文件或用户配置，未启动真实游戏自动化。之后按用户指令实施的修复另行记录。

### 发现概览

| 编号 | 优先级 | 发现 | 证据 |
|---|---|---|---|
| B01 | P1 | 黑标界面切换配置后，旧表单自动写入新配置 | 真实组件与 hooks 隔离复现 |
| B02 | P1 | 陈旧保存刷新版本后跨配置重试，卸载不能阻止 | 真实 hooks 隔离复现 |
| B03 | P1 | 试运行被当成正式轮次，利润查询无法正常恢复 | 真实 Rust 状态模块复现及调用链核对 |
| B04 | P2 | 保存期间撤销到原值，旧响应反向覆盖撤销 | 真实 hooks 隔离复现 |
| B05 | P2 | 限时商品补偿重试重新执行冻结子弹目标，突破当天重试上限 | 生产调用链核对、真实兑换模块复现 |
| B06 | P2 | 交易行入口等待期间到期的制作失去优先权 | 真实交易行模块及替身 driver 复现 |
| Q01 | P2 | 六处 Clippy 告警使严格质量门禁失败 | 命令退出码 101 |
| D01 | P2 | 锁定的网络加密库和构建依赖命中安全公告 | 注册表、OSV、依赖树交叉核验 |

P1 表示优先修复的数据正确性或核心自动化问题；P2 表示明确的功能、质量或依赖风险。这里的优先级是项目修复顺序，不能与第三方漏洞公告的严重性等级直接等同。

## 一、审计范围与基线

- 审计起点为 `47936c96cf82b44434cd0fc8927a18cd07344511` 加当时未提交修改。
- 审计期间工作区由外部操作提交为 `23daaa73dd15358d05c7ac943dbd1cdaeee90b88`。已比较差异：功能源码与依赖内容等同审计起点；该提交另外收录了原已存在的界面评审文档。因此本报告结果仍适用于该提交。
- 盘点范围：`src` 和 `src-tauri/src` 下 269 个代码文件、112,632 行，包含测试、样式与演示代码。重点审查共享保存链、配置切换、特勤处调度、冻结计划、重试、依赖和构建配置；没有逐行穷尽所有文件。
- CodeGraph 包装命令未输出内容；改用其 JavaScript 入口后可正常查询，再以当前源码核验。
- 工具版本：Bun 1.3.14、Node 24.22.0、Rust 1.98.0；目标环境为 Windows。

复现均使用真实业务模块，替换 IPC、原生输入或外部环境。没有将隔离复现等同于真实桌面端到端验证；游戏界面识别、设备兼容性、休眠恢复及安装更新仍需后续实机回归。

## 二、功能缺陷

### B01 · P1 · 黑标界面切换配置后，旧表单覆盖新配置

**触发条件：** 在黑标界面打开计时器或连发器，切换到内容不同的配置。无需事先存在未保存编辑。

**根因：** 配置切换会增加 `reloadNonce`，战地壳用它重挂载工具页，黑标壳没有对应处理。后端推送新配置时，计时器等页面仅更新 `bootstrap`，旧 `form` 留在原组件中；旧表单与新基线不同，自动保存将其当作用户修改。

证据位置：

- [blackmark-shell.tsx:61](D:/Project/rust/delta-auto-tools/src/components/app/blackmark-shell.tsx:61)：主内容直接保留 children，没有配置切换 key。
- [console-shell.tsx:144](D:/Project/rust/delta-auto-tools/src/components/app/console-shell.tsx:144)：已有 `reloadNonce` 重挂载方案。
- [use-profile.tsx:145](D:/Project/rust/delta-auto-tools/src/hooks/use-profile.tsx:145)：切换后刷新配置并增加 nonce。
- [timer-page.tsx:155](D:/Project/rust/delta-auto-tools/src/components/app/timer-page.tsx:155)、[rapidfire-page.tsx:220](D:/Project/rust/delta-auto-tools/src/components/app/rapidfire-page.tsx:220)：状态事件只更新 bootstrap。
- [use-bootstrap-form.ts:134](D:/Project/rust/delta-auto-tools/src/hooks/use-bootstrap-form.ts:134)：据新基线计算脏状态。

**隔离复现：** 使用真实黑标壳和共享 hooks，模拟页面实际采用的状态事件处理：

```text
切换后表单：A-settings
切换后后端基线：B-settings
随后保存请求：profile=B, revision=2, value=A-settings
```

**最小修复方向：** 黑标主内容沿用现有配置重挂载语义，并补两套壳的配置切换回归测试。该修复仍需与 B02 一起实施，仅重挂载不能取消已经排队的旧保存。

### B02 · P1 · 陈旧保存无条件刷新版本重试，绕过配置隔离

**触发条件：** 旧配置存在进行中或排队中的保存，用户切换配置；旧请求在切换之后被后端以陈旧版本拒绝。

**根因：** [use-bootstrap-form.ts:178](D:/Project/rust/delta-auto-tools/src/hooks/use-bootstrap-form.ts:178) 只匹配“配置保存已陈旧”，随后刷新版本并重发同一份旧数据。保存任务没有绑定配置身份，也没有在重试前检查挂载状态或请求是否作废。

后端 [settings.rs:132](D:/Project/rust/delta-auto-tools/src-tauri/src/settings.rs:132) 的版本拒绝原本有效；前端重试使旧数据获得新配置的合法版本。[timer/mod.rs:1168](D:/Project/rust/delta-auto-tools/src-tauri/src/timer/mod.rs:1168) 的成功保存路径还会写回当前激活的配置快照。

**隔离复现：** 主动卸载旧组件后，仍产生第二次保存：

```text
第一次：profile=A, revision=1, value=A-edited
切换配置并卸载旧页面；第一次请求返回陈旧版本错误
第二次：profile=B, revision=2, value=A-edited
```

**最小修复方向：** 保存任务绑定配置 ID 和有效期；只有配置身份未改变、任务未取消时才允许刷新版本重试。卸载或切换配置时取消尚未发送的队列任务。保留同一配置内因后台写入推进版本而重试的能力，不能简单删除所有重试。

### B03 · P1 · 试运行错误进入正式轮次相位，利润查询停止恢复

**触发条件：** 利润筛选启用，调度器已启动且未暂停；登录、制作等试运行覆盖一次调度轮询。

**根因：** [special_ops/mod.rs:9392](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/mod.rs:9392) 用“存在任意运行快照”判断运行中，并在第 9396 行把该值作为利润窗口的 `active_round`。而 [profit/runtime.rs:362](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/profit/runtime.rs:362) 对 `ActiveRound` 自保持，并清空下次查询时间。试运行清理不调用正式轮次的结束逻辑。

[profit/runtime.rs:180](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/profit/runtime.rs:180) 的取消逻辑也保留该相位；真正的 `end_active_round` 在 [special_ops/mod.rs:8854](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/mod.rs:8854) 的正式轮次 worker 中。

**真实状态模块复现：**

```text
初始：WaitingNextQuery，next=Some(1000)
试运行期间：ActiveRound
试运行结束、版本递增：ActiveRound，next=None
暂停再继续：ActiveRound，next=None
换天：WaitingNextQuery，next=Some(1000)
```

**影响边界：** 若没有其他路径结束正式轮次或重置运行身份，常规查询和截止查询都可能停滞。换天、修改利润规则、切换配置、重启等重置可以解除；不能描述为永久不可恢复。

**最小修复方向：** 保留“任意运行存在则禁止并发启动”的判断；另用 `run_kind == Round` 构造利润窗口。可复用 [special_ops/mod.rs:4361](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/mod.rs:4361) 已有的正确判定。不要在通用试运行清理中无条件清除正式轮次资格。

### B04 · P2 · 保存期间撤销到原值，旧响应反向覆盖撤销

**触发步骤：** 原值 A → 改成 B 并触发保存 → 请求返回前改回 A → 旧请求成功返回。

**根因：** [use-autosave.ts:61](D:/Project/rust/delta-auto-tools/src/hooks/use-autosave.ts:61) 在表单不脏时直接返回，编辑版本只在脏表单分支递增。撤销到旧基线后，版本没有变化；[use-bootstrap-form.ts:187](D:/Project/rust/delta-auto-tools/src/hooks/use-bootstrap-form.ts:187) 的旧响应检查因此通过，第 197 行把表单改回 B。

**隔离复现：** 撤销时 `form=original, isDirty=false, version=1`，旧响应完成后 `form=edited`。摩斯等没有完整 bootstrap 推送兜底的页面可受影响。

**最小修复方向：** 编辑版本与“是否需要保存”分离，任何新编辑都使旧响应失效。旧响应可以更新已保存基线，但不能覆盖更新后的表单；若旧请求已把 B 写盘，还需将用户最终选择的 A 再保存，单纯忽略响应不足以恢复存储。

### B05 · P2 · 限时商品补偿重试忽略任务子集，突破子弹重试上限

**触发条件：** 同一账号的一桶任务同时含子弹和限时商品；某子弹当天失败次数初始为一，本次普通失败后达到二；随后限时商品页面就绪超时触发补偿重试。

**根因：** [round_runner.rs:206](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/round_runner.rs:206) 已在补偿任务中清空 `ammo_target_ids`；但 [special_ops/mod.rs:7650](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/mod.rs:7650) 仅判断原冻结配置有无子弹，第 7681 行再次执行完整冻结目标集合，没有应用当前任务的子集。

[ammo_runtime.rs:318](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/ammo_runtime.rs:318) 使用冻结的 `retry_count < 2`，未重读最新运行态；[special_ops/mod.rs:229](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/mod.rs:229) 每次普通失败继续递增计数。

**隔离复现与边界：** 真实兑换模块连续接收相同冻结目标，替身 driver 记录失败次数 `1 → 2 → 3`。生产调用链已确认补偿路径确实重复传入这组目标。这里证明的是额外执行和超重试；已成功目标另有页面识别保护，不能据此断言重复扣款。

**最小修复方向：** 按当前任务 ID 子集裁剪冻结配置；空子集直接跳过子弹分支。真正执行前再次检查当天成功日与剩余重试次数。

### B06 · P2 · 交易行入口等待期间到期的制作被当作旧任务

**触发条件：** 进入交易行前无到期制作；入口点击或固定等待期间有制作到期；后续没有更晚的新制作到期。

**根因：** [market_runtime.rs:252](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/market_runtime.rs:252) 仅在入口点击前检查制作。第 270 行在入口等待结束后才取基线，把等待期间到期的制作也纳入“旧任务”；第 306 行只在最新到期时间严格大于基线时让位。

**真实模块复现：** 替身 driver 在入口等待阶段令制作到期，最终 `purchases=5, yield_clicks=0, stop=Completed`。程序完成全部五次购买，没有按制作优先规则让位。

**最小修复方向：** 入口点击前记录基线；入口等待结束后检查新到期制作并让位。保留避免同一旧任务反复触发切号的设计，不恢复无条件全量到期判断。

## 三、质量验证与测试缺口

| 检查 | 实际结果 |
|---|---|
| `bun run build` | 通过；包含 TypeScript 检查及生产构建 |
| `bun run test:coverage` | 44 个文件、603 个测试通过；覆盖率门槛通过 |
| `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check` | 通过，退出码 0 |
| `cargo clippy --locked --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` | 失败，退出码 101；六处告警 |
| `cargo test --locked --manifest-path src-tauri/Cargo.toml -- --test-threads=1` | 1,102 个单元测试和 8 个集成测试通过；5 个单元测试、1 个文档测试按既有标记跳过 |
| 前端竞态隔离复现 | 三个场景复现 |
| 后端状态与 driver 隔离复现 | 三个场景复现 |

没有重复执行整条 `bun run check`：其关键阶段已分别执行，Clippy 失败后仍独立完成 Rust 测试。不能将当前状态描述为“全量门禁通过”。

### Q01 · 严格静态检查失败

| 位置 | 告警 | 建议 |
|---|---|---|
| [fingerprint/matching.rs:338](D:/Project/rust/delta-auto-tools/src-tauri/src/fingerprint/matching.rs:338) | `too_many_arguments`，12 个参数 | 将真实共享搜索状态集中为局部状态对象；避免只为消警告制造多层抽象 |
| [fingerprint/pipeline.rs:188](D:/Project/rust/delta-auto-tools/src-tauri/src/fingerprint/pipeline.rs:188) | `type_complexity`，五元组候选 | 使用有语义字段的小结构体，降低位置解构错误风险 |
| [privacy_screen.rs:469](D:/Project/rust/delta-auto-tools/src-tauri/src/privacy_screen.rs:469) | 两处 `chunks_exact_to_as_chunks` | 采用数组切片 API，保持原有尾部余数处理语义 |
| [special_ops/windows_ocr.rs:150](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/windows_ocr.rs:150) | 同上，一处 | 同上 |
| [wgc_capture.rs:72](D:/Project/rust/delta-auto-tools/src-tauri/src/wgc_capture.rs:72) | 同上，一处 | 同上 |

这些是当前 Rust 1.98.0 下的门禁失败，不等于六个运行时缺陷。[ci.yml:17](D:/Project/rust/delta-auto-tools/.github/workflows/ci.yml:17) 使用浮动 stable 工具链；新 lint 会改变门禁结果。可记录并固定经过验证的工具链，另设定期升级任务；不能用降低所有告警级别掩盖问题。

### 覆盖率通过，但关键生命周期未覆盖

本次覆盖率：行 29.20%、语句 28.57%、函数 23.27%、分支 28.24%。`use-bootstrap-form.ts` 与 `use-autosave.ts` 的实际执行覆盖率为零，`use-profile.tsx` 行覆盖率为 0.99%。这解释了为何保存纯逻辑测试通过，实际 hooks 组合仍可复现竞态。

最值得补的测试是行为组合：两种界面的配置切换、陈旧请求与卸载、保存期间撤销、试运行与利润查询共存、限时商品重试子集、交易行进场期间制作到期。暂不建议仅为覆盖率数字给每个展示组件增加形式化测试。

## 四、保持功能的精简与优化

### 低风险精简候选

| 类别 | 候选与证据 | 收益与约束 |
|---|---|---|
| `delete` | [checkbox.tsx](D:/Project/rust/delta-auto-tools/src/components/ui/checkbox.tsx)、[dropdown-menu.tsx](D:/Project/rust/delta-auto-tools/src/components/ui/dropdown-menu.tsx)、[spinner.tsx](D:/Project/rust/delta-auto-tools/src/components/ui/spinner.tsx)、[table.tsx](D:/Project/rust/delta-auto-tools/src/components/ui/table.tsx) 无源码导入者 | 四文件合计 413 行；已检查静态导入、动态导入、两个入口及全文引用。删除主要减少维护面，不承诺打包收益 |
| `delete` | [field.tsx:10](D:/Project/rust/delta-auto-tools/src/components/ui/field.tsx:10) 的五个闲置定义、[card.tsx:37](D:/Project/rust/delta-auto-tools/src/components/ui/card.tsx:37) 的三个、[popover.tsx:40](D:/Project/rust/delta-auto-tools/src/components/ui/popover.tsx:40) 的四个，以及 [AboutDialog](D:/Project/rust/delta-auto-tools/src/components/app/about-page.tsx:353) | 合计 206 行定义；删除专属导入和导出，保留实际使用的 AboutPanel |
| `delete` | [input_simulation.rs:519](D:/Project/rust/delta-auto-tools/src-tauri/src/input_simulation.rs:519) 等三个旧输入入口及其专属 helper、[player.rs:136](D:/Project/rust/delta-auto-tools/src-tauri/src/recognition/player.rs:136) 的旧同步音频入口 | 合计 77 行定义；实际输入已走带按住时长和取消能力的入口，音频走命令队列 |
| `shrink` | [check.ps1:23](D:/Project/rust/delta-auto-tools/scripts/check.ps1:23) 先运行普通测试，再运行相同范围的覆盖率测试 | 保留覆盖率这一遍即可；同步调整命令顺序测试。减少一次完整测试执行，未单独测量节省时间 |
| `delete` | [package.json:41](D:/Project/rust/delta-auto-tools/package.json:41) 的 `css-select`、`css-tree`、`domutils`、`htmlparser2` 无业务或脚本直接导入 | 可删四项直接声明；传递依赖仍可能保留，不能写成少安装四个包 |

**计数口径：** 413 + 206 + 77 = 696 行候选源码规模；清理后的净差异需实际修改后统计。尚未实施删除。

闲置导出明细：`FieldSet/FieldLegend/FieldTitle/FieldSeparator/FieldError`、`CardTitle/CardAction/CardFooter`、`PopoverAnchor/PopoverHeader/PopoverTitle/PopoverDescription`、`AboutDialog`。

输入入口明细：`click_region_center_cancellable`、`click_screen_point_cancellable`、`double_click_region_and_copy_cancellable`；不能连带删除仍有生产调用的滚轮接口。

### 构建与运行开销

1. **正式构建排除设计演示入口，保留开发预览。** [vite.config.ts:40](D:/Project/rust/delta-auto-tools/vite.config.ts:40) 将演示页列为正式入口。本次生成演示专用 CSS 480,399 字节、JS 11,809 字节，合计 492,208 字节，另有 HTML。可通过显式演示构建保留它，正式桌面构建仅保留主入口。演示源码仍是设计依据，不应删除。共享字体不计入该收益，压缩后的安装包收益须另测。
2. **修复失效的懒加载边界。** [App.tsx:12](D:/Project/rust/delta-auto-tools/src/App.tsx:12) 静态导入实用工具模块的两个组件，第 50–54 行又动态导入同一模块，构建已输出 `INEFFECTIVE_DYNAMIC_IMPORT`。最小方案是统一懒加载并复用现有 Suspense；保留 mode 分支、透明窗口背景及轮询清理。
3. **空闲计时器悬浮窗停止逐帧更新。** [sync-overlay-window.tsx:33](D:/Project/rust/delta-auto-tools/src/components/app/sync-overlay-window.tsx:33) 只判断窗口可见性，空列表、全部空闲或已完成时仍逐帧 `setNow`。可仅在存在运行中计时器时启用时钟，运行期间保留平滑显示。尚未做 CPU 或功耗采样，不给节电比例。

本次构建耗时 55.21 秒，工具报告 Tailwind 插件耗时占比高；构建与其他验证并行执行，该数据不是独立性能基准。不能据此承诺排除演示入口后构建时间减半。

### 不宜以“精简”为由删除的内容

- `settingsRevision`、保存队列、generation 取消和紧急释放；本次问题恰在这些机制的组合边界。
- 序列化兼容字段、账号运行态、人工校正路径和冻结任务标识。
- Radix 的交互与可访问性行为、原生 overlay 生命周期、热键冲突规则。
- 内部仍被使用的 `DialogClose`、`ScrollBar`、`SelectScroll*`，不能仅凭没有外部导入认定为死代码。
- `image` 和 `rodio` 的默认格式支持，不能未经输入格式盘点直接关闭，否则可能改变用户可导入图片和音频的范围。

`special_ops/mod.rs` 当前有 20,301 行，包含测试。按职责搬移代码可改善导航，但不会自动消除复杂度；应先修上面的状态边界，再按保存、运行装配、调度适配等现有职责逐步整理，避免一次整体重写。

## 五、依赖安全核查

版本与公告均为 2026-10-20 实时查询结果。执行了 `bun outdated`、`bun audit --json`，并将 Cargo.lock 中 703 个注册表包提交 OSV 批量查询；随后用 Windows 目标的实际 Cargo 依赖树筛选。

Rust 原始结果命中 14 个包、23 条数据库记录，其中包含两组 GHSA/RUSTSEC 别名，去掉别名后是 21 个公告 ID；还有多条仅表示停止维护。不能把它们描述为“本应用存在 23 个可利用漏洞”。

| 依赖 | 核验结果 | 本项目处理建议 |
|---|---|---|
| `source-map-js 1.2.1` | Bun audit 命中高危拒绝服务公告，修复版为 1.2.2；经 Tailwind、PostCSS、覆盖率工具等引入 | 优先更新锁定版本。当前主要属于构建工具链暴露面，没有证据证明桌面业务直接接收不可信 source map |
| `rustls 0.23.43` | Windows 实际依赖树包含；来自 reqwest 和 updater。命中四个去重后的公告，0.23.46 覆盖这些修复 | 优先更新至 0.23.46 或后续兼容补丁，并测试利润查询及更新下载 |
| `zip 4.6.1` | Windows updater 引入；OSV 命中三项解压公告，修复范围指向 9.0.0 | 需要单独追踪上游。最新 updater 2.14.0 仍声明 `zip ^4`，不能声称升级 updater 就消除这些告警；不能强制覆盖到不兼容主版本 |
| `quinn-proto 0.11.17` | 锁文件命中三项公告，但当前 Windows 实际构建依赖树不含该包；项目未启用 reqwest 的 HTTP/3 | 记录锁文件债务，不列为当前运行时漏洞；未来启用 HTTP/3 前至少更新到修复范围 0.11.18 以上，查询时最新为 0.11.19 |
| `glib`、`proc-macro-error`、`zbus_names`、`zvariant`、`zvariant_derive` | 锁文件有告警，当前 Windows 实际构建依赖树未包含 | 区分目标平台，若以后支持其他系统再评估；不计入当前 Windows 可触达风险 |
| `paste`、五个 `unic-*` 包 | 实际依赖树存在，公告性质为停止维护 | 跟进 image/Tauri 上游替换；停止维护不等于已证实可利用漏洞 |

`rustls` 告警还需区分条件：当前没有启用 `brotli`，对应证书解压公告的触发条件不成立；未发现自定义会话缓存把 TLS 秘密以 Debug 输出的代码。握手边界和密钥交换预测的修复仍值得更新，不能因此忽略整个包的安全补丁。

`zip` 的部分问题涉及 Unix 权限或在 Linux/macOS 验证的符号链接行为；当前 updater 下载后先验证签名，再安装。项目正式发布流程使用签名 exe。没有建立本项目接受攻击者任意 ZIP 的利用链，报告将其列为上游依赖风险，不声称本机可被直接提权。

公告与上游依据：

- [source-map-js：GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q)
- [rustls：握手加密层边界](https://rustsec.org/advisories/RUSTSEC-2026-0285.html)、[会话 Debug 信息](https://rustsec.org/advisories/RUSTSEC-2026-0346.html)、[Brotli 解压](https://rustsec.org/advisories/RUSTSEC-2026-0348.html)、[密钥交换预测](https://rustsec.org/advisories/RUSTSEC-2026-0349.html)
- [zip：权限保留](https://rustsec.org/advisories/RUSTSEC-2026-0367.html)、[符号链接目标](https://rustsec.org/advisories/RUSTSEC-2026-0368.html)、[经链接修改权限](https://rustsec.org/advisories/RUSTSEC-2026-0369.html)
- [updater 2.14.0 的实际依赖要求](https://crates.io/api/v1/crates/tauri-plugin-updater/2.14.0/dependencies)

本次采用 OSV 数据库扫描，未安装或运行 cargo-audit；扫描结果不是完整安全审计证明。

## 六、可更新依赖清单

表中“当前”取锁定版本；“候选”取查询时最新稳定版。没有实际升级或验证这些候选的兼容性。部分 npm 声明精确锁定版本，需要显式调整；Rust 常见版本字符串是兼容区间，但 Cargo.lock 仍锁住当前解析结果。

### 前端：18 项直接依赖有新版本

| 依赖 | 当前 → 候选 | 升级方式 |
|---|---|---|
| `@tauri-apps/api` | 2.11.1 → 2.12.4 | 与 Rust Tauri、CLI、插件同批验证 |
| `@tauri-apps/cli` | 2.11.4 → 2.12.3 | 同上 |
| `@tauri-apps/plugin-dialog` | 2.7.2 → 2.8.3 | 与 Rust 同名插件配套 |
| `@tauri-apps/plugin-opener` | 2.5.4 → 2.7.2 | 同上，复查 capability |
| `@tauri-apps/plugin-process` | 2.3.1 → 2.4.0 | 同上，验证重启 |
| `react`、`react-dom` | 19.2.8 → 19.3.1 | 两者一起更新，重点回归真实 hooks 生命周期 |
| `@types/react` | 19.2.18 → 19.3.0 | 随 React 验证 |
| `@types/react-dom` | 19.2.5 → 19.3.0 | 随 React 验证 |
| `radix-ui` | 1.6.7 → 1.8.1 | 验证对话框焦点、弹层和键盘操作 |
| `tailwind-merge` | 3.6.0 → 3.7.0 | 检查冲突 class 合并结果 |
| `@vitejs/plugin-react` | 6.1.0 → 6.1.2 | 可作为构建补丁批次 |
| `daisyui` | 5.7.21 → 5.7.50 | 两套壳及 overlay 做视觉回归 |
| `vite` | 8.2.2 → 8.3.4 | 验证开发服务器、生产 CSP 和打包 |
| `vitest`、`@vitest/coverage-v8` | 4.1.11 → 5.0.5 | 主版本迁移，必须配对；独立批次 |
| `typescript` | 6.0.3 → 7.0.2 | 主版本迁移，单独评估配置、类型检查与工具链 |
| `chromakit-react` | 0.1.16 → 0.7.1 | 零主版本跨次版本，不按普通补丁处理；回归颜色选择和主题保存 |

其他直接前端依赖未被本次 `bun outdated` 列为过期。版本来源：[npm 注册表](https://registry.npmjs.org/) 的实时查询结果。

### Rust：24 项直接依赖及构建依赖中，15 项有新稳定版

| 依赖 | 当前 → 候选 | 升级方式 |
|---|---|---|
| `tauri` | 2.11.5 → 2.12.4 | Tauri 栈配套验证；不用 3.0 alpha |
| `tauri-build` | 2.6.3 → 2.7.3 | 同上 |
| `tauri-plugin-dialog` | 2.7.2 → 2.8.3 | 与前端同名插件配套 |
| `tauri-plugin-opener` | 2.5.4 → 2.7.2 | 同上 |
| `tauri-plugin-process` | 2.3.1 → 2.4.0 | 同上 |
| `tauri-plugin-window-state` | 2.4.1 → 2.5.0 | 验证窗口尺寸、位置与多显示器恢复 |
| `tauri-plugin-updater` | 2.10.1 → 2.14.0 | 验证签名、正式版更新、测试版策略；仍有 zip 上游问题 |
| `serde_json` | 1.0.151 → 1.0.154 | 优先兼容补丁；旧配置往返测试 |
| `thiserror` | 2.0.20 → 2.0.21 | 优先兼容补丁 |
| `reqwest` | 0.13.4 → 0.13.5 | 联动检查 rustls 实际锁定版本 |
| `crossbeam-channel` | 0.5.16 → 0.5.17 | 兼容补丁；验证 worker 停止与事件队列 |
| `tokio` | 1.53.1 → 1.54.0 | 验证取消、定时器、调度唤醒 |
| `uuid` | 1.25.0 → 1.28.0 | 验证配置 ID 与序列化 |
| `rodio` | 0.20.1 → 0.23.0 | API 迁移，单独处理；本机音频设备实测 |
| `windows` | 0.61.3 → 0.62.2 | API 迁移，单独验证 WGC、OCR、WinRT 生命周期 |

本次查询未发现更高稳定版的直接依赖：`serde 1.0.229`、`url 2.5.8`、`xcap 0.9.8`、`enigo 0.6.1`、`image 0.25.10`、`tempfile 3.27.0`、`willhook 0.6.3`、`chrono 0.4.45`、`windows-sys 0.61.2`。

版本来源：[crates.io 注册表](https://crates.io/)。当前同时存在多个 `windows`/`windows-sys` 传递版本；上表仅列项目直接使用的版本，不能为了消除版本重复强制统一所有上游依赖。

## 七、建议实施顺序与验收

1. **先修正确性。** B01/B02 联动处理；B03 独立修正运行类型判定；随后修 B04–B06。每项补一个能够复现原问题的行为回归测试，保留配置格式、命令名称、业务顺序、重试上限和暂停语义。
2. **恢复可重复门禁。** 修正六处 Clippy 告警，记录验证工具链；保留严格告警策略。所有门禁通过后再将其作为升级基线。
3. **安全补丁独立提交。** 优先更新 `source-map-js` 和 `rustls` 的兼容修复版本；检查实际锁文件，不只看 manifest。保留签名验证，追踪 updater/zip 上游。
4. **做纯删除与构建清理。** 无引用代码、无直接用途依赖、重复测试步骤分别提交。演示源码保留；正式包排除演示入口需验证主界面仍完整。
5. **分组更新依赖。** 兼容补丁 → Tauri 栈 → React/UI → 主版本/API 迁移。每组独立回归，失败可独立撤回。

最低回归清单：两套壳切换配置与自动保存；多账号到期顺序、限时补偿和交易行让位；暂停/紧急停止；热键冲突和录制；透明窗口与多显示器；图片/音频导入；利润请求与正式版签名更新。无需为本次清理重新设计状态机或引入新的通用框架。

## 八、证据与复查入口

本报告的复现日志摘录已写入对应发现，原始日志和临时脚本保留在以下位置；系统清理临时目录后这些辅助文件可能失效。

- [构建日志](C:/Users/xuyue/AppData/Local/Temp/delta-audit-20261020/build.log)
- [前端覆盖率日志](C:/Users/xuyue/AppData/Local/Temp/delta-audit-20261020/coverage.log)
- [Clippy 完整输出](C:/Users/xuyue/AppData/Local/Temp/delta-audit-20261020/clippy.log)
- [Rust 测试日志](C:/Users/xuyue/AppData/Local/Temp/delta-audit-20261020/rust-test.log)
- [前端隔离复现脚本](C:/Users/xuyue/AppData/Local/Temp/delta-frontend-audit-hooks.ts)、[复现输出](C:/Users/xuyue/AppData/Local/Temp/delta-audit-20261020/frontend-repro.log)
- [利润状态复现脚本](C:/Users/xuyue/AppData/Local/Temp/delta-backend-audit-565610e2a2534365ad40680cd7a21dad/profit_trial.rs)
- [交易行与子弹复现脚本](C:/Users/xuyue/AppData/Local/Temp/delta-backend-audit-565610e2a2534365ad40680cd7a21dad/market_ammo.rs)
- [Rust 版本核查结果](C:/Users/xuyue/AppData/Local/Temp/delta-audit-20261020/rust-versions-final.json)
- [OSV 原始公告结果](C:/Users/xuyue/AppData/Local/Temp/delta-audit-20261020/rust-osv.json)、[生产依赖分类](C:/Users/xuyue/AppData/Local/Temp/delta-audit-20261020/advisory-production-classification.json)

以上为修复前的审计结论，不保证未审查路径没有其他缺陷。已排除没有建立触发链的推测性问题，避免把潜在风险、旧文档要求和已修复历史问题重复计为当前缺陷。

## 九、功能修复与验证记录

修复日期：2026-10-20。本轮完成 B01–B06，保留现有功能范围、Tauri command、配置序列化格式、窗口 label 与 mode 参数。新增 23 项前端真实组件/hook 回归和 8 项 Rust 回归；依赖声明、锁文件及版本号未改，未实施第四节的代码删除与依赖升级建议。

| 编号 | 已实施修复 | 回归重点 |
|---|---|---|
| B01 | [黑标壳](D:/Project/rust/delta-auto-tools/src/components/app/blackmark-shell.tsx:64) 的工具容器 key 包含 reloadNonce，与战地壳一致 | 配置切换后读取新表单，旧表单不自动写回新配置；身份事件与命令响应不重复重载 |
| B02 | [保存任务](D:/Project/rust/delta-auto-tools/src/hooks/use-bootstrap-form.ts:167) 绑定 Profile 身份、会话与挂载有效期；[revision 刷新](D:/Project/rust/delta-auto-tools/src/hooks/use-profile.tsx:283) 直接核验身份，重试前后均检查任务有效性 | 卸载、排队、刷新途中切换、A→B→A、本窗口同 ID 重新应用、迟到事件；保留同 Profile 后台 revision 推进后的单次重试 |
| B03 | [利润窗口](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/mod.rs:1462) 接收运行快照，只把 Round 视为 active_round；scheduler 的 active_run 仍阻止任意运行并发 | 七种试运行结束后查询仍可继续；正式轮次必须等 end_active_round 才释放相位 |
| B04 | [自动保存](D:/Project/rust/delta-auto-tools/src/hooks/use-autosave.ts:37) 在撤销、禁用、卸载时使旧版本失效；旧成功响应更新保存基线，表单只在没有后续编辑时回填 | updateForm、直接 setForm、手动保存及同批撤销；最终界面与磁盘均恢复撤销值 |
| B05 | [子弹执行子集](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/mod.rs:3615) 取当前任务 ID 与冻结配置交集，再核验最新成功日、重试预算及人工失败；空集跳过战术部门导航 | 限时商品补偿不重跑原子弹；已成功、次数耗尽、人工失败、已删除目标跳过；执行日用于筛选和持久化，冻结点击点及顺序保留 |
| B06 | [交易行制作基线](D:/Project/rust/delta-auto-tools/src-tauri/src/special_ops/market_runtime.rs:252) 移到入口点击前；首次购买前与后续购买之间检查停止边界及新到期制作 | 入口点击/等待期间到期会让位；未到期制作不打断；紧急停止、暂停、窗口关闭优先 |

前端回归执行真实 `ProfileProvider`、`BlackmarkShell`、`useBootstrapForm` 和 `useAutosave`，仅替换 IPC 与浏览器环境。初始 15 项回归在修复前有 12 项失败；修复后扩展至 23 项全部通过。交叉复核另补“后台 revision 推进后重命名配置”用例，避免把元数据事件误判为重新应用并丢弃未保存编辑。初始化延迟、StrictMode 旧加载响应、刷新期间卸载或继续编辑、切换失败后的 saving 清理也纳入回归。

Rust 新增回归在旧行为下确认试运行相位、子弹子集/运行态、交易行入口时序断言失败，再验证修复后通过；正式轮次相位保留测试作为对照。B03/B05 还完成独立调用链复核，确认生产路径使用实际执行日，且空子集在进入子弹分支前过滤。

### 最新验证结果

| 检查 | 结果 |
|---|---|
| `bun run build` | 通过，包含 TypeScript 检查和生产构建；原有实用工具静态/动态混合导入警告仍在 |
| `bun run test:coverage` | 45 个文件、626 个测试通过，覆盖率门槛通过 |
| 前端覆盖率 | 行 32.71%、语句 31.89%、函数 25.61%、分支 30.04% |
| `cargo fmt --manifest-path src-tauri/Cargo.toml -- --check` | 通过 |
| `cargo test --locked --manifest-path src-tauri/Cargo.toml -- --test-threads=1` | 1,110 个单元测试及 8 个集成测试通过；既有 5 个单元测试与 1 个文档测试保持忽略 |
| `cargo clippy --locked --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` | 仍失败，退出码 101；与 Q01 相同的六处既有告警，没有新增告警 |
| `git diff --check` | 通过 |
| CodeGraph 同步 | 成功，更新 7 个源码/测试文件 |

本轮各验证阶段独立执行，全量前端测试通过覆盖率命令执行，未额外重复运行全量普通 Vitest 或完整 `bun run check`。严格 Clippy 未通过，不能宣称全量质量门禁通过。Q01 的六处告警、D01 依赖风险及精简建议仍待后续处理。

同步文档：[配置系统](D:/Project/rust/delta-auto-tools/droid-wiki/systems/profile-system.md)、[系统架构](D:/Project/rust/delta-auto-tools/droid-wiki/overview/architecture.md)、[特勤处](D:/Project/rust/delta-auto-tools/droid-wiki/features/special-ops.md)。

验证边界：没有启动真实游戏自动化，没有进行安装包签名或更新安装实测。现有 Profile 事件不携带操作来源，本轮没有扩展事件格式；同 ID 重新应用由本窗口命令成功路径处理，元数据事件保持编辑，不将其擅自解释为跨窗口重新应用。

本轮日志：[前端构建](C:/Users/xuyue/AppData/Local/Temp/delta-fixes-20261020/build.log)、[前端覆盖率](C:/Users/xuyue/AppData/Local/Temp/delta-fixes-20261020/coverage.log)、[Rust 测试](C:/Users/xuyue/AppData/Local/Temp/delta-fixes-20261020/rust-test.log)、[严格 Clippy](C:/Users/xuyue/AppData/Local/Temp/delta-fixes-20261020/clippy.log)、[CodeGraph 同步](C:/Users/xuyue/AppData/Local/Temp/delta-fixes-20261020/codegraph-sync.log)。
