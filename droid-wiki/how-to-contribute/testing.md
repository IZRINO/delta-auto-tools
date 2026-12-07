# 测试

## 统一质量门禁

本地和 Windows CI 共用 `bun run check`。依次运行 TypeScript、Vitest、V8 覆盖率、Rust fmt、Clippy `-D warnings` 和 Rust 测试。任一步失败即退出。CI 使用 Node.js 24 执行 Vitest，Rust 测试使用 `--test-threads=1`，避免 Windows 原生进程和窗口测试并发争用。[门禁脚本](../../scripts/check.ps1) · [CI 工作流](../../.github/workflows/ci.yml)

v1.1.0 发布验证记录含 626 项前端测试、1,110 项 Rust 单元测试和 8 项集成测试通过。严格 Clippy 阶段报告六处既有警告，完整门禁失败。[v1.1.0 验证结果](../../docs/releases/v1.1.0.md#验证结果)

## 前端测试

运行全部测试用 `bun run test`，带覆盖率用 `bun run test:coverage`。V8 覆盖率检查 `src/**/*.{ts,tsx}`，排除 `src/blackmark-demo.tsx` 和 Vitest 默认排除项。全局阈值为 lines 25.49%、statements 25.67%、functions 22.31%、branches 25.76%。`autosave-queue.ts`、`tauri-listener.ts`、`recognition-card-reducer.ts` 的 lines 阈值均为 90%。[依赖与脚本](../../package.json) · [覆盖率配置](../../vite.config.ts)

```powershell
bunx vitest run src/components/app/morse-utils.test.ts
```

### 前端测试文件

`c0a76ac` 中 `src/` 有 45 个 `*.test.*` 文件。检索命令与统计口径见 [代码库统计](../by-the-numbers.md)。

| 范围 | 测试文件 |
|------|----------|
| 关于页、工具导航、共享工具页 | [about-deps](../../src/components/app/about-deps.test.ts)、[about-update](../../src/components/app/about-update.test.ts)、[active-tool](../../src/components/app/active-tool.test.ts)、[app-ui](../../src/components/app/app-ui.test.ts)、[tool-nav](../../src/components/app/tool-nav.test.ts) |
| 计时、计数、连发、收藏 | [counter-utils](../../src/components/app/counter-utils.test.ts)、[favorites-utils](../../src/components/app/favorites-utils.test.ts)、[rapidfire-page](../../src/components/app/rapidfire-page.test.ts)、[rapidfire-types](../../src/components/app/rapidfire-types.test.ts)、[timer-ipc-chain](../../src/components/app/timer-ipc-chain.test.ts)、[timer-utils](../../src/components/app/timer-utils.test.ts)、[tool-lifecycle](../../src/components/app/tool-lifecycle.test.ts) |
| 密码识别和实用小工具 | [fingerprint-utils](../../src/components/app/fingerprint-utils.test.ts)、[morse-utils](../../src/components/app/morse-utils.test.ts)、[practical-tools-types](../../src/components/app/practical-tools-types.test.ts) |
| 识别触发 | [recognition-card-editor](../../src/components/app/recognition-card-editor.test.ts)、[recognition-card-reducer](../../src/components/app/recognition-card-reducer.test.ts)、[recognition-page](../../src/components/app/recognition-page.test.ts)、[recognition-utils](../../src/components/app/recognition-utils.test.ts) |
| 特勤处 | [Moligod scraper](../../src/components/app/special-ops-moligod-scraper.test.ts)、[操作提示窗](../../src/components/app/special-ops-operation-overlay.test.ts)、[工具页](../../src/components/app/special-ops-page.test.tsx)、[利润筛选](../../src/components/app/special-ops-profit-filter.test.tsx)、[利润工具](../../src/components/app/special-ops-profit-utils.test.ts)、[类型](../../src/components/app/special-ops-types.test.ts)、[工具函数](../../src/components/app/special-ops-utils.test.ts) |
| 配置方案、攻略和主题 | [profile-switcher](../../src/components/app/profile-switcher.test.ts)、[profile-utils](../../src/components/app/profile-utils.test.ts)、[strategy-page](../../src/components/app/strategy-page.test.tsx)、[strategy-utils](../../src/components/app/strategy-utils.test.ts)、[theme-utils](../../src/components/app/theme-utils.test.ts) |
| 基础组件 | [main-next-themes](../../src/components/ui/main-next-themes.test.ts)、[position-move-queue](../../src/components/ui/position-move-queue.test.ts)、[sonner-theme](../../src/components/ui/sonner-theme.test.ts) |
| Hooks | [autosave-queue](../../src/hooks/autosave-queue.test.ts)、[use-autosave](../../src/hooks/use-autosave.test.ts)、[use-bootstrap-form-logic](../../src/hooks/use-bootstrap-form-logic.test.ts)、[use-bootstrap-form](../../src/hooks/use-bootstrap-form.test.tsx)、[use-hotkey-recorder](../../src/hooks/use-hotkey-recorder.test.ts)、[use-profile](../../src/hooks/use-profile.test.ts) |
| 日志、窗口和 Tauri 契约 | [logging](../../src/lib/logging.test.ts)、[overlay-windows](../../src/lib/overlay-windows.test.ts)、[quality-gate-config](../../src/lib/quality-gate-config.test.ts)、[security-config](../../src/lib/security-config.test.ts)、[tauri-listener](../../src/lib/tauri-listener.test.ts) |

## Rust 测试

`src-tauri/src/` 含各模块内联单元测试。`src-tauri/tests/` 有两个集成测试文件。

| 文件 | 范围 |
|------|------|
| [special_ops_async_command_contract.rs](../../src-tauri/tests/special_ops_async_command_contract.rs) | 特勤处命令的 async 和注册契约、走查热键顺序、窗口时序 |
| [windows_manifest_contract.rs](../../src-tauri/tests/windows_manifest_contract.rs) | 校验主程序和测试程序的 Windows 清单及嵌入权限 |

```powershell
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml -- --test-threads=1
# 按测试名过滤
cargo test --manifest-path src-tauri/Cargo.toml decodes_single_digit_patterns -- --test-threads=1
```

`recognition/player.rs` 中需要本地 Windows 音频设备的测试标记为 `#[ignore]`，可以在具备设备的环境中用 `--include-ignored` 运行指定测试。[音频测试](../../src-tauri/src/recognition/player.rs)

## 添加测试

- 为新增纯逻辑或回归场景补相关 `*.test.ts` / `*.test.tsx` 用例。
- 修改序列化结构时验证旧设置读取、默认值和 serde 往返。
- 更改热键冲突规则时更新 Rust 热键测试。[热键测试](../../src-tauri/src/hotkeys.rs)

## Markdown 与 Mermaid

在仓库根目录运行 Wiki 校验。Bun 从当前项目加载 `linkedom`，从临时目录加载 Mermaid 解析器和 `jsdom`。

```powershell
bun install --frozen-lockfile
$mermaidDir = Join-Path $env:TEMP 'delta-wiki-mermaid-11.12.1'
if (-not (Test-Path -LiteralPath $mermaidDir)) {
    New-Item -ItemType Directory -Path $mermaidDir | Out-Null
}
bun add --cwd $mermaidDir --exact mermaid@11.12.1 jsdom@26.1.0
bun scripts/wiki-docs.mjs check $mermaidDir
```

校验覆盖 Git 已跟踪和未忽略的 Markdown，排除 `docs/superpowers/`。脚本检查相对目标、页内锚点、源码行号、本机绝对路径、Wiki 元数据与 Mermaid。遇到 Git shim 未返回输出时，将 `DELTA_WIKI_GIT` 指向真实 `git.exe`，然后重跑。[Wiki 脚本](../../scripts/wiki-docs.mjs)
