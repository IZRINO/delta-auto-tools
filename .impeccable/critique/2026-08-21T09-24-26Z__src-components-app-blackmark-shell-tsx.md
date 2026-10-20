---
target: src/components/app/blackmark-shell.tsx
total_score: 17
max_score: 40
na_heuristics:
p0_count: 2
p1_count: 2
timestamp: 2026-08-21T09-24-26Z
slug: src-components-app-blackmark-shell-tsx
---
Method: dual-agent (A: 01a02395-6f11-75a2-bf9e-2f14dcd19f65 · B: 01a02395-6f16-7b63-b125-35d26ee65ba9)

# Critique: 夜航黑标生产壳

Target: `src/components/app/blackmark-shell.tsx`（含特勤处首屏、设置、计时器、日月切换）
Mode: Operate
Live: `http://[::1]:1420/`（浏览器预览，原生命令禁用）

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | 零账号规格格写「就绪」；失败与人工检查在折页下 |
| 2 | Match System / Real World | 2 | 设置「界面世界与配色正交」「色相」是设计备忘录 |
| 3 | User Control and Freedom | 2 | 恢复/已人工检查不在第一击；配置折页无明确退出层级 |
| 4 | Consistency and Standards | 1 | 同一滚动容器叠黑标壳与 daisyUI card/collapse/toggle |
| 5 | Error Prevention | 1 | 空态伪装就绪；预览态「继续」可点、原生命令已关 |
| 6 | Recognition Rather Than Recall | 2 | Dock 十个无字图标；摩斯 glyph 像省略号 |
| 7 | Flexibility and Efficiency | 2 | 不记忆上次工具；冷启动摩斯而不是特勤处 |
| 8 | Aesthetic and Minimalist Design | 2 | 英雄区签发过；配置区是零件仓库 |
| 9 | Error Recovery | 1 | 值机归来找不到失败；账号表动作在 dock 下 |
| 10 | Help and Documentation | 2 | Dock tip 有；设置文案对值机玩家无帮助 |
| **Total** | | **17/40** | **Poor** |

## Design Specificity Verdict

**LLM assessment:** 壳是为这个产品签发的，芯还是战地控制台换皮。顶栏三色条、Noto Sans SC 700/300、空心「继续」、碳纤 transform 扫光、底 dock 反转 + 3px 条，对得上权威演示。一离开英雄区就穿帮：特勤处同一滚动容器仍挂 daisyUI `card` / `collapse` / `btn-primary` / `toggle-primary`；计时器只有标题壳，规格格为零。BMW M 语法停在装饰层。

**Deterministic scan:** CLI `detect.mjs` 对 7 个 TSX 退出码 0、零 findings（TSX 走正则，未扫 CSS）。浏览器注入 5 视口（特勤处/计时器/设置 × 夜航，设置/特勤处 × 日间）有计算样式命中。日间 `low-contrast` 实锤：`--bm-muted` `#7a7a7a` 在画布 `#f1f1f1` 上 3.8:1，规格格标签在白底 4.3:1。预览横幅 `#f4b400` on `#f2ede3` 1.6:1。nested-cards 打在特勤处账号卡与设置关于许可卡。edge-flush-cards 打在 `article.bm-spec`（全出血规格格，权威演示如此，记为假阳性）。body 级 `repeating-stripes-gradient` / `codex-grid-background` 是承诺的碳纤，假阳性。`text-occlusion` 打在检测 overlay 自己的标签，假阳性。hidden collapse 的 cramped-padding / layout-transition 不计入用户可见。

**Visual overlays:** 注入成功。live-server :8400 已停。overlay 横幅拦截了日月按钮点击，日间视口改 localStorage 初始化。CLI 干净不等于页面干净。

## Overall Impression

门面是夜航黑标，值班台还是战地零件箱。最大机会：让值机归来第一眼看见「哪条任务死了」，而不是巨型标题下面的假「就绪」。

## What's Working

1. 签发过的壳：画布、标题、短三色条、空心继续、dock 反转与自制 SVG，不是 remixicon。
2. 特勤处一旦打开，「继续」在标题行右侧，主约束第一击成立。
3. 日间是结构反转，不是 valentine 换皮。日月按钮形态变换，不是换图标。

## Priority Issues

**[P0] 同一屏两套制式**
- Why: Dual Line Rule 在生产壳上已破。配置/校准/账号卡仍是 daisyUI。
- Fix: 黑标世界禁止再挂战地组件树；配置按 bm-spec / bm-table / bm-btn 重做，或至少不要在英雄区后再复制一套账号动作。
- Suggested command: `/impeccable distill`（特勤处配置折页）然后 `/impeccable layout`

**[P0] 值机回来看不见失败，还被标成就绪**
- Why: 零账号规格格「就绪」是假状态。已人工检查在视口外。文案声称第一击，实测第一击是空时间轴。
- Fix: 无账号不得写就绪；已人工检查进英雄动作行，与继续同排。
- Suggested command: `/impeccable polish`

**[P1] 默认页是摩斯，且不记忆**
- Why: 成功定义是点一次继续。冷启动 / 刷新把值机丢进局内工具。
- Fix: World B 默认特勤处。
- Suggested command: `/impeccable polish`

**[P1] Dock 切设置色相卡；摩斯四横点像省略号**
- Why: 1280×800 下设置夜航/日间卡被 dock 压住。摩斯 glyph 不可识别。
- Fix: 主区底留白按真实 dock 高度；摩斯改点划。
- Suggested command: `/impeccable polish`

**[P2] 日间对比度与读数字重没过自己的规范**
- Why: muted 3.8:1；规格标签 4.3:1；`.bm-spec .value` 700 压过 readout 600。
- Fix: 日间 muted 加深；读数选择器提高优先级。
- Suggested command: `/impeccable polish`

## Persona Red Flags

**Alex:** 打开先摩斯，十个图标里找盾牌。找到后继续位置对，校准仍是战地表单。双添加账号会怀疑写入路径。

**Sam:** Skip link 与 dock aria-label 在。日间 12px 标签对比失败。Dock 未选中只靠 hover tip。全局开关胶囊与直角语法冲突。

**值机玩家:** 冷启动摩斯。特勤处首屏说就绪。要滚过空时间轴才到账号表。会以为系统没事，或只会点继续。

## Minor Observations

- 水印日间更脏，和巨型标题抢轮廓。
- Header 仍用 daisyUI navbar；产品名 uppercase 对中文几乎无效果。
- 计时器总开关与顶栏全局开两个主开关，World B 没有解释。
- 关于页许可表在值机路径上是噪音。
- 浏览器预览横幅 daisyUI warning，日间几乎不可读。

## Questions

值机玩家凌晨回来，第一眼该是哪条任务死了，还是这台电脑很贵？

十个 dock 图标是给组织者看的，还是给挂机的人看的？特勤处为什么不是单独值班表面？

特勤处配置故意不拆子页。那 2175px 战地表单是过渡债，还是值班和校准必须同一滚动条？
