# 攻略网站

攻略页的 `strategy-content` 以主窗口为 parent，由 WebView2 直接加载当前站点。工具栏「浏览器」可用系统浏览器打开当前网址。参见 [页面实现](../../src/components/app/strategy-page.tsx)。

## 源码结构

```text
src/components/app/
├── strategy-page.tsx   # 页面编排、子 WebView 生命周期与 bounds 同步
└── strategy-utils.ts  # 站点、刷新档位、bounds 与 localStorage 工具
```

前端用 `@tauri-apps/api/webviewWindow` 管理内嵌内容窗。远程内容匹配 `strategy` capability，其 permission 列表为空。参见 [前端实现](../../src/components/app/strategy-page.tsx#L263) 和 [远程 capability](../../src-tauri/capabilities/strategy.json)。

## 站点模型

`StrategySite` 包含：

- `id`：站点唯一标识
- `shortLabel` / `label`：Left Index Rail 与内容区文案
- `url`：WebView2 加载地址
- `favicon`：站点图标
- `description`：站点摘要
- `builtin`：站点来源标记，保存站点列表时筛去 `true` 条目

预置站点为 `kkrb` 与 `orzice`。初次打开时将预置数据写入 `localStorage`。当前实现会把从列表删除的预置站点再次合并到可选列表。参见 [站点合并](../../src/components/app/strategy-utils.ts#L316) 和 [删除入口](../../src/components/app/strategy-page.tsx#L442)。

## 运行流程

```mermaid
flowchart TD
    A["StrategyPage 选择站点"] --> B["计算 strategy-content bounds"]
    B --> C["创建或重建子 WebView"]
    C --> D["WebView2 直接加载站点 URL"]
    D --> E["监听容器尺寸与窗口位置"]
    E --> F["同步 PhysicalPosition / PhysicalSize"]
    G["刷新计时器"] --> C
    H["打开 Dialog/Profile 浮层"] --> I["关闭子 WebView"]
    I --> C
```

## 主要功能

- **站点标签**：切换预置或用户站点
- **新增/删除站点**：可添加或删除自定义站点
- **刷新档位**：支持关闭、30 秒、1 分钟、2 分钟、5 分钟和 10 分钟。到点重建当前内容窗。参见 [刷新选项](../../src/components/app/strategy-utils.ts#L48)。
- **bounds 同步**：容器尺寸或窗口位置变化时更新子 WebView 物理坐标
- **浮层保护**：打开全局设置 Dialog 或 Profile 菜单时关闭子 WebView，关闭浮层后重建，避免原生 WebView2 覆盖 DOM 浮层

## 布局

黑标不套 `BlackmarkPage` 英雄区。站点 Tab、地址栏、新增/删除/刷新留在顶条；其下 `strategy-content` 铺到 dock 上沿。子 WebView 是原生窗口，铺到窗口底会盖住 dock，不能再收。外层页面不滚动，滚动只发生在 WebView 内。战地控制台同样是当前窗口铺满，不套第二层页面滚动。

## 约束

- 必须使用主窗口内嵌 `strategy-content` 子 WebView
- 不得创建独立浏览器窗口
- 不得使用 `iframe` / `srcDoc`
- 不得隐藏 Left Index Rail
- 新增站点必须通过 `http` / `https` URL 校验
- 不得让应用壳与 WebView 同时出现纵向滚动条

## 修改入口

| 需求 | 修改位置 |
|------|---------|
| 新增内置站点 | `strategy-utils.ts` 的 `BUILTIN_STRATEGY_SITES` |
| 调整站点持久化/刷新档位 | `strategy-utils.ts` |
| 调整子 WebView 生命周期 | `strategy-page.tsx` |
| 调整内嵌区域 bounds | `normalizeStrategyContentBounds` / `normalizeVisibleStrategyContentBounds` |

## 相关系统

- [全局总开关](../systems/global-state.md)
- [主题引擎](../systems/theme-engine.md)
