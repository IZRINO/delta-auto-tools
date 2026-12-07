# 第三方声明

本页列出主要直接依赖和随安装包分发的资源。依赖版本以锁文件为准，许可证以对应版本上游发布的声明为准。[前端清单](package.json) · [Rust 清单](src-tauri/Cargo.toml) · [前端锁文件](bun.lock) · [Rust 锁文件](src-tauri/Cargo.lock)

## 内置指纹锁图库

内置图库包含 9 人的指纹锁纹路图，取自声明采用 GPL-3.0 的 Binbin-miao/DeltaForcePwdTool。纹路图截自《三角洲行动》局内指纹锁，游戏素材的版权归游戏发行方。本项目打包的这批图只含纹路。启动时程序向用户图库的空槽补入这些图。[来源仓库](https://github.com/Binbin-miao/DeltaForcePwdTool) · [资源来源记录](src-tauri/resources/fingerprint/SOURCE.txt) · [打包配置](src-tauri/tauri.conf.json#L41-L43)

## 前端、图标和字体

| 依赖或资源 | 许可证 | 上游 |
| --- | --- | --- |
| React、React DOM | MIT | [React](https://github.com/react/react) |
| Radix UI | MIT | [Radix Primitives](https://github.com/radix-ui/primitives) |
| Tailwind CSS | MIT | [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) |
| daisyUI | MIT | [daisyUI](https://github.com/saadeghi/daisyui) |
| `@tauri-apps/api` 与使用的 Tauri 前端插件 | Apache-2.0 或 MIT | [Tauri](https://github.com/tauri-apps/tauri) · [Tauri 插件](https://github.com/tauri-apps/plugins-workspace) |
| `@remixicon/react` | Remix Icon License 1.0 | [Remix Icon 4.9.0 许可](https://github.com/Remix-Design/RemixIcon/blob/v4.9.0/License) |
| `@fontsource-variable/inter` | SIL Open Font License 1.1 | [Inter](https://github.com/rsms/inter) |
| `@fontsource-variable/jetbrains-mono` | SIL Open Font License 1.1 | [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) |
| `chromakit-react`、`culori`、`sonner` | MIT | [ChromaKit](https://github.com/garrettsiegel/chromakit) · [Culori](https://github.com/Evercoder/culori) · [Sonner](https://github.com/emilkowalski/sonner) |
| Vite、Vitest | MIT | [Vite](https://github.com/vitejs/vite) · [Vitest](https://github.com/vitest-dev/vitest) |
| TypeScript | Apache-2.0 | [TypeScript](https://github.com/microsoft/TypeScript) |

This project uses icons from Remix Icon (https://remixicon.com), licensed under the Remix Icon License v1.0.

## Rust 原生依赖

| 依赖 | 许可证 | 上游 |
| --- | --- | --- |
| Tauri 及 dialog、opener、window-state、updater、process 插件 | Apache-2.0 或 MIT | [Tauri](https://github.com/tauri-apps/tauri) · [Tauri 插件](https://github.com/tauri-apps/plugins-workspace) |
| `image` | MIT 或 Apache-2.0 | [image](https://github.com/image-rs/image) |
| `xcap` | Apache-2.0 | [XCap](https://github.com/nashaofu/xcap) |
| `enigo` | MIT | [Enigo](https://github.com/enigo-rs/enigo) |
| `willhook` | MIT | [willhook](https://github.com/myood/willhook-rs) |
| `windows`、`windows-sys` | MIT 或 Apache-2.0 | [windows-rs](https://github.com/microsoft/windows-rs) |
| `rodio` | MIT 或 Apache-2.0 | [Rodio](https://github.com/RustAudio/rodio) |
| `serde`、`serde_json` | MIT 或 Apache-2.0 | [Serde](https://github.com/serde-rs/serde) · [Serde JSON](https://github.com/serde-rs/json) |
| `tokio` | MIT | [Tokio](https://github.com/tokio-rs/tokio) |
| `reqwest` | MIT 或 Apache-2.0 | [reqwest](https://github.com/seanmonstar/reqwest) |
| `uuid`、`chrono` | MIT 或 Apache-2.0 | [UUID](https://github.com/uuid-rs/uuid) · [Chrono](https://github.com/chronotope/chrono) |

本项目自身的源代码许可见 [LICENSE](LICENSE)。
