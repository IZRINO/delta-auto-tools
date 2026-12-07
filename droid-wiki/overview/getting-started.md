# 快速开始

## 前置条件

- Windows x64，桌面构建目标为 NSIS。参见 [Tauri 配置](../../src-tauri/tauri.conf.json)。
- [Bun](https://bun.sh/) 用于前端包管理和脚本
- [Rust](https://rustup.rs/) 工具链（stable）
- [Tauri 2 前置条件](https://v2.tauri.app/start/prerequisites/)：Windows 上需要 WebView2 运行时和 MSVC 构建工具

## 安装

```bash
bun install
```

安装 `package.json` 中的所有前端依赖。

## 运行

### 仅前端开发服务器

```bash
bun run dev
```

Vite 在 `http://localhost:1420` 启动，端口已占用时退出。浏览器模式用于查看 UI，原生能力需要桌面进程。参见 [Vite 配置](../../vite.config.ts) 和 [原生环境检测](../../src/hooks/use-native-shell.ts)。

### 完整桌面开发

先打开管理员 PowerShell，再执行：

```bash
bun run tauri dev
```

该命令以桌面开发模式启动 Vite 和 Tauri。热键、截屏、透明窗口需要桌面进程。桌面 manifest 要求管理员权限。参见 [Tauri 配置](../../src-tauri/tauri.conf.json) 和 [Windows manifest](../../src-tauri/windows/app.manifest)。

### PM2 编排

仓库有 `ecosystem.config.cjs`，将 Vite 和 Tauri 拆为两个 PM2 进程。Tauri 进程会等待端口 1420 可用后启动。

## 构建

### 前端构建

```bash
bun run build
```

执行 `tsc && vite build`，产物在 `dist/`。

### 桌面构建（NSIS 安装包）

```bash
bun run tauri build
```

产物为 `src-tauri/target/release/bundle/nsis/delta-auto-tools_<version>_x64-setup.exe`。

正式版签名与 `latest.json` 生成步骤见 [部署与发布](../deployment.md)。

## 测试

### 前端测试

```bash
bun run test              # 全部 Vitest 测试
bun run test:coverage     # 运行覆盖率与阈值检查
bun run check             # Windows 质量门禁
```

运行单个文件：

```bash
bunx vitest run src/components/app/morse-utils.test.ts
```

### Rust 测试

```bash
cargo check --manifest-path src-tauri/Cargo.toml    # 编译检查
cargo test --manifest-path src-tauri/Cargo.toml     # Rust 测试
```

运行单个测试：

```bash
cargo test --manifest-path src-tauri/Cargo.toml <test_name>
```

门禁调用与覆盖率范围见 [测试](../how-to-contribute/testing.md)。

## 版本号同步

更新版本号时必须同步修改三个文件：`package.json`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json`。如 `Cargo.lock` 中本包版本随解析更新，也应一并提交。
