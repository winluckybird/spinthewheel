# 05: 工具页模板逐页重设计决策

**Type:** grilling
**Status:** resolved
**Blocked by:** 01 设计系统基线（Design System Baseline）, 02 转盘扇区配色与对比度决策, 03 FAQ 与使用说明内容决策

## Question

确定共享 `ToolPage` 模板（覆盖 10 个预设工具页）的逐区块重设计决策：H1/描述/SEO 文案层级、「How this wheel helps / Classroom ideas」区块、转盘首屏焦点、FAQ/使用说明、内链导航、明暗两态。须保持每页独立 Title/Description/H1/Canonical、结构化预设数据驱动与静态可抓取，不逐页复制视觉代码。

## Answer

用户一轮 grilling 全盘采纳推荐：**单一共享 `ToolPage` 模板 + `toolPresets` 数据驱动，仅用 `tokens.css` token 换肤，不逐页复制视觉代码、不改 `Wheel.astro` 内部逻辑、不新增依赖或切换控件**。覆盖 9 个工具页（首页另算，合计 10 页）。

**区块顺序（整页，与 04 首页 tool-first 对齐）**：紧凑页头（`h1` + 描述）→ `Wheel`（首屏主角）→ intro/useCases card 区块 → `ToolLinks`。关键变更：把 intro/useCases 从原「转盘之上」移到「转盘之后」，让转盘成为首屏焦点；`ConsentBanner` 仍由 `BaseLayout` 置 `<slot />` 之后。

**逐区块决策与 token 引用**
| 区块 | 布局与层级 | token |
|---|---|---|
| 页头 | 紧凑，不设 hero；`h1` = `preset.h1`，描述 = `preset.description`，保留静态首屏 SEO | `--font-heading`、`--color-foreground`、`--color-muted-foreground` |
| 外层 main | 沿用 `max-w-5xl`，区块间距 `--space-xl` / `--space-2xl` | `--color-background`、`--color-foreground` |
| Wheel | 仅 token 包裹与换肤，不改内部 DOM/脚本；`storageNamespace` / `initialOptions` / `allowNoRepeat` / `allowRemoveWinner` 由 preset 驱动 | `--color-card`、`--color-card-foreground`、`--color-border`、`--radius-lg`、`--shadow-sm`；CTA `--color-accent` / `--color-on-accent` |
| intro/useCases | 置于 Wheel 之后的 card 容器；两个 `h2` 读 `tools.section.intro`（"How this wheel helps"）与 `tools.section.useCases`（"Ways to use it"，03 定稿、替换原 `Classroom ideas`）；段落读 `preset.intro` / `preset.useCases` | `--color-card`、`--color-card-foreground`、`--color-muted-foreground`、`--color-border`、`--radius-lg`、`--shadow-sm` |
| ToolLinks | 沿用 04 的 token 化换行链接列表，`current={preset.id}`，触控目标 ≥44px | `--color-border`、`--color-accent`、`--color-primary` |

**元数据与跨页一致性约束**
- 每页独立 Title / Description / H1 / Canonical / OG 继续由 `BaseLayout` 从 `toolPresets` 生成，不逐页手写；结构化预设数据驱动，静态 HTML 可抓取、禁用 JS 内容可见。
- 不放 FAQ、不放 How to use（03 定稿只落首页）；差异只来自 `toolPresets` 与 `en.json`，9 页共享同一模板与同一套 token。

**明暗与响应式/无障碍口径**
- 所有视觉取值只引 `tokens.css` CSS 变量、不写死十六进制；明暗沿用 `Wheel` 现有 Light/Dark 下拉（`[data-theme="dark"]` / `.dark`），不新增全局切换控件。
- 焦点环 `--color-ring`；保持 Ticket 09 的 44px 触控、`:focus-visible`、稳定可访问名称、结果播报与明暗两态；响应式 375/768/1024/1440 无横向溢出；静态首屏 SEO 与禁用 JS 可见性不变。

**实现指向（留待后续 `/to-tickets` → `/implement`，本票不改业务代码）**
- 调整 `ToolPage.astro` 区块顺序与 token 化，小标题文案键从 `en.json` 读取；沿用 Playwright 页面级 + Vitest 引擎级接缝验证，不新增视觉回归依赖或测试接缝。
