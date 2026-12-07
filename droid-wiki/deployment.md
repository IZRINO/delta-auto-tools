# 部署与发布

Delta Auto Tools 通过 GitHub Releases 分发 Windows x64 NSIS 安装包。GitHub Actions 执行 Windows 质量门禁。安装包在本地构建并手动上传。[Tauri 主配置](../src-tauri/tauri.conf.json) · [CI 工作流](../.github/workflows/ci.yml)

## 构建

### 签名正式版构建

正式版继续使用与 `plugins.updater.pubkey` 对应的私钥。首次设置密钥可运行 `.\scripts\setup-update-key.ps1`。它读取用户目录下的密钥，并将公钥写入 Tauri 配置。私钥留在仓库外。[密钥设置脚本](../scripts/setup-update-key.ps1)

未设密码的密钥可用签名脚本。它从 `%USERPROFILE%\.tauri\delta-auto-tools.key` 读取私钥，调用 `bun run tauri build`，构建日志写入 `build-output.log`。[签名构建脚本](../scripts/build-release.ps1)

```powershell
.\scripts\build-release.ps1
```

若密钥有密码，设置 `TAURI_SIGNING_PRIVATE_KEY` 为私钥内容，并设置 `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` 后运行 `bun run tauri build`。正式版安装包和签名位于：

- `src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe`
- `src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe.sig`

### Beta 构建

Beta 构建使用覆盖配置关闭 `bundle.createUpdaterArtifacts`，只生成 NSIS 安装包。[Beta 覆盖配置](../src-tauri/tauri.beta.conf.json)

```powershell
bun run tauri build --config src-tauri/tauri.beta.conf.json
```

### latest.json

正式版构建后，用 PowerShell 7 运行生成脚本。脚本默认从 Cargo 读取版本，只选与版本匹配的安装包及其 `.sig`，并写入 `src-tauri/target/release/bundle/latest.json`。清单记录 UTC 发布时间、`windows-x86_64` 下载地址与签名，输出编码为 UTF-8 无 BOM。[更新清单脚本](../scripts/generate-latest-json.ps1)

```powershell
pwsh -File ./scripts/generate-latest-json.ps1
```

## 版本编号

Beta 版本格式为 `<major>.<minor>.<patch>-beta.<N>`。更新器按主、次、补丁版本号比较，同数值正式版高于预发布版。代码对同数值预发布后缀按字符串排序。[版本比较实现](../src-tauri/src/about/mod.rs#L190)

发布时同步 [package.json](../package.json)、[Cargo.toml](../src-tauri/Cargo.toml) 和 [tauri.conf.json](../src-tauri/tauri.conf.json)。若 Cargo 更新本包锁定记录，同时提交 `src-tauri/Cargo.lock`。Win32 应用清单的 `assemblyIdentity` 为独立字段，安装包和更新器使用 Tauri 包版本。[版本读取](../src-tauri/src/about/mod.rs#L177) · [应用清单](../src-tauri/windows/app.manifest)

## 发布流程

1. 同步版本，运行 `bun run check`，如实记录失败项。
2. 按通道构建并核对产物。正式版额外校验 `latest.json` 的版本、下载文件名和签名。
3. 提交 `发布 v<version>`，在正文记录实际变更与验证结果。
4. 创建版本标签 `git tag -a v<version> -m "发布 v<version>"`。确认发布后推送目标提交与标签。
5. 创建 GitHub Release。正式版上传 `.exe`、`.sig` 和 `latest.json`。Beta 标记 `--prerelease`，只上传 `.exe`。
6. 运行 `gh release view v<version> --json tagName,isDraft,isPrerelease,assets` 核对通道与资产。

[v1.1.0 发布说明](../docs/releases/v1.1.0.md)记录了正式版构建结果及当时严格 Clippy 阶段的六项告警。

## 自动更新机制

正式版与 Beta 使用同一份正式通道端点 `https://github.com/IZRINO/delta-auto-tools/releases/latest/download/latest.json`。例如，仍运行 `1.0.0-beta.26` 的客户端可以升级到 `1.1.0`。Windows 更新安装模式为 `passive`。[Tauri 更新配置](../src-tauri/tauri.conf.json) · [更新命令](../src-tauri/src/about/mod.rs)

## GitHub Wiki 更新

仓库中的 `droid-wiki/` 是 Wiki 内容来源。用相对路径连接仓库文件与 Wiki 页。同步脚本将各章写入扁平 slug，重写跨页链接，生成 `Home.md`、中文 `_Sidebar.md` 与旧音频页面的跳转说明。[Markdown 校验](how-to-contribute/testing.md#markdown-与-mermaid) · [Wiki 脚本](../scripts/wiki-docs.mjs)

从仓库根目录运行，`$wikiDir` 指向本次临时克隆目录。

```powershell
$wikiDir = Join-Path $env:TEMP ('delta-auto-tools-wiki-' + [guid]::NewGuid())
git clone https://github.com/IZRINO/delta-auto-tools.wiki.git $wikiDir
bun scripts/wiki-docs.mjs sync $wikiDir
git -C $wikiDir status --short
git -C $wikiDir diff --stat
```

审阅 `git diff` 与 `git status`，包括 diff 统计中尚未显示的新页面。同步脚本只更新目标目录里的页面文件。维护者确认差异和校验结果后再提交、推送至 Wiki 仓库。
