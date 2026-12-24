# 04: 首页逐页重设计决策

**Type:** grilling
**Status:** resolved
**Blocked by:** 01 设计系统基线（Design System Baseline）, 02 转盘扇区配色与对比度决策, 03 FAQ 与使用说明内容决策

## Question

确定首页的逐区块重设计决策：首屏焦点与转盘位置、标题/H1 与描述层级、Wheel 与 WheelShare 的视觉容器与间距、同意条位置、FAQ/使用说明区块、内链导航呈现、明暗两态表现。须保持静态首屏 SEO 内容、响应式与 Ticket 09 无障碍基线，且所有视觉取值引用设计系统 token。

## Answer

用户一轮 grilling 全盘采纳推荐：**保持 tool-first 与现有 DOM 结构，仅用设计系统 token 换肤，不改 `Wheel.astro` 内部逻辑、不新增依赖或切换控件**。

**区块顺序（整页）**：紧凑页头（`h1` + 一行描述）→ `Wheel`（首屏主角）→ `WheelShare` → `How to use` → `FAQ` → `ToolLinks`；`ConsentBanner` 由 `BaseLayout` 置于 `<slot />` 之后、全站共享、底部非阻塞。

**逐区块决策与 token 引用**
| 区块 | 布局与层级 | token |
|---|---|---|
| 页头 | 紧凑，不设独立 hero、不放大标题；`h1` + 一行描述保留静态首屏 SEO 内容 | `--font-heading`、`--color-foreground`、`--color-muted-foreground` |
| 外层 main | 沿用 `max-w-5xl`，区块间距 `--space-xl` / `--space-2xl` | `--color-background`、`--color-foreground` |
| Wheel / WheelShare | 各置于 card 表面，不改写组件内部 DOM/脚本；主操作按钮 | `--color-card`、`--color-card-foreground`、`--color-border`、`--radius-lg`、`--shadow-sm`；CTA `--color-accent` / `--color-on-accent` |
| How to use / FAQ | 按 03 定稿落位于 WheelShare 后、ToolLinks 前，各自 card 容器；`h2` 标题、`h3` 问题 + 原生 `<details>` 默认折叠、静态 HTML 全文可见；150–300ms 纯 CSS 过渡并遵循 `prefers-reduced-motion` | `--color-card`、`--color-card-foreground`、`--color-muted-foreground`、`--color-border`、`--radius-lg` |
| ToolLinks | 换行链接列表 + 顶部边框分隔，链接下划线，当前页 `aria-current="page"` 以主色/字重强调，触控目标 ≥44px | `--color-border`、`--color-accent`、`--color-primary` |
| ConsentBanner | 沿用 BaseLayout 位置，仅替换 slate 配色 | `--color-card`、`--color-border`、`--color-muted-foreground`、`--color-accent` |

**明暗与响应式/无障碍口径**
- 首页所有视觉取值只引用 `tokens.css` CSS 变量，不写死十六进制；明暗切换沿用 `Wheel` 现有 Light/Dark 下拉（`[data-theme="dark"]` / `.dark`），不新增全局切换控件。
- 焦点环取 `--color-ring`；保持 Ticket 09 的 44px 触控、`:focus-visible`、稳定可访问名称、结果播报与明暗两态；响应式 375/768/1024/1440 无横向溢出；静态首屏 SEO 内容与禁用 JS 可见性不变。

**实现指向（留待后续 `/to-tickets` → `/implement`，本票不改业务代码）**
- 以 CSS 类 + Tailwind arbitrary token 值落地于 `index.astro` 与共享组件；沿用 Playwright 页面级 + Vitest 引擎级接缝验证，不新增视觉回归依赖或测试接缝。
