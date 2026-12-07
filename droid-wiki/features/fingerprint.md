# 指纹密码

指纹密码用名条 OCR 认人，再用图库中的档案指纹匹配候选九宫格并按序点击。名条读不中，或读中后该角色无法配齐时，回退图库匹配。参见 [指纹识别管线](../../src-tauri/src/fingerprint/pipeline.rs)。

## 启用与关闭

`v1.1.0` 加入独立 `enabled` 开关。新设置和缺少该字段的旧配置默认启用。关闭时禁用识别入口并清除 `fingerprint` 热键绑定。录制结束不会恢复关闭的工具。识别线程返回后，后端在发送点击前重新读取开关。参见 [默认值](../../src-tauri/src/fingerprint/types.rs)、[开关与点击流程](../../src-tauri/src/fingerprint/mod.rs)。

## 目录

```text
src-tauri/src/fingerprint/
├── mod.rs        # ToolLogic、command、热键、采集
├── matching.rs   # 占用方差、档位、贪心分配、点击顺序
├── pipeline.rs   # 截屏 → 认人 → 配图 → 点序
├── overlay.rs    # 名条 / 9 候选 / 8 档案槽 / 最多 7 个点击区域框选
├── types.rs
├── settings.rs   # fingerprint_settings.json + fingerprint-images/
├── events.rs
src/components/app/
├── fingerprint-page.tsx
├── fingerprint-overlay.tsx
├── fingerprint-types.ts
└── fingerprint-utils.ts
```

## 流程

1. 布局页：候选 9 格必框。名条只要框一次位置（识别 OCR 读字），不要每个角色采名条图。档案 8 槽在图库页，只给采 1–X 用。
2. 图库。安装包内置 9 人档案指纹，启动时填充空槽。新角色可按姓名添加并逐个采集档案指纹。参见 [资源来源](../../src-tauri/resources/fingerprint/SOURCE.txt)。
3. 识别。热键默认为 `F6`，策略为 `AllowHold`。九宫格一次截包围盒，名条另行截图给 Windows OCR。后端按有纹格数定档，以同尺寸灰度 NCC 和全局分配匹配档案指纹。参见 [识别管线](../../src-tauri/src/fingerprint/pipeline.rs) 和 [匹配](../../src-tauri/src/fingerprint/matching.rs)。
4. 点击。识别成功且 `autoClickEnabled` 开启时，先按 `1 → N` 点击九宫格中心，再执行配置的 `clickRegions`。额外点击全部完成后，可按配置的 `afterClickHotkey`。仅识别入口不发送点击。参见 [执行流程](../../src-tauri/src/fingerprint/mod.rs)。

`fingerprint_settings.json` 独立保存，Profile 切换不应用该文件。图库图片保存在配置目录的 `fingerprint-images/`。参见 [指纹存储](../../src-tauri/src/fingerprint/settings.rs) 和 [快照字段](../../src-tauri/src/profile/types.rs)。

## Command

`fingerprint_get_bootstrap`、`fingerprint_save_settings`、`fingerprint_set_hotkey_recording`、`fingerprint_begin_region_selection`、`fingerprint_overlay_submit_selection`、`fingerprint_overlay_cancel_selection`、`fingerprint_run`、`fingerprint_capture_name`、`fingerprint_capture_archive`、`fingerprint_delete_person`、`fingerprint_read_image`。

事件：`fingerprint://run-finished`、`fingerprint://selection-progress`、`fingerprint://hotkey-error`。overlay mode：`fingerprint-overlay`。
