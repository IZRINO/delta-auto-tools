# 趣闻

数据基于 `master` 提交 `c0a76ac`。口径见 [代码库统计](by-the-numbers.md)。

## 数字摩斯与热键的早期记录

现用数字解码器路径始于 2026-04-19 的 `ec02384`。文件有 37 个物理行，使用 10 项码表解码 `0`–`9`，未知模式返回错误。热键文件路径始于 2026-05-17 的 `1a63170`，当前有 2,061 行，管理普通和 hold scope、冲突校验与事件分发。[数字解码器](../src-tauri/src/morse/decoder.rs) · [热键实现](../src-tauri/src/hotkeys.rs)

## 行数较多的源文件

按各目录中单文件物理行数排序，包含空行、注释和测试。

| 范围 | 文件 | 物理行 |
|------|------|-------:|
| Rust | [special_ops/mod.rs](../src-tauri/src/special_ops/mod.rs) | 20,612 |
| Rust | [recognition/mod.rs](../src-tauri/src/recognition/mod.rs) | 2,498 |
| Rust | [timer/mod.rs](../src-tauri/src/timer/mod.rs) | 2,417 |
| 前端 | [special-ops-page.tsx](../src/components/app/special-ops-page.tsx) | 1,996 |
| 前端 | [recognition-utils.test.ts](../src/components/app/recognition-utils.test.ts) | 1,524 |
| 前端 | [rapidfire-page.tsx](../src/components/app/rapidfire-page.tsx) | 1,200 |

## 旧配置名

代码仍识别 `audio_settings.json`、`timer_counter_state.json` 两个旧文件名，分别用于识别卡片设置和计数器运行值迁移。[识别设置迁移](../src-tauri/src/recognition/settings.rs) · [计数器运行值迁移](../src-tauri/src/counter/counter_state.rs)
