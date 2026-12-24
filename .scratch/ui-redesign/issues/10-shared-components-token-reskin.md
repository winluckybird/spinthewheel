# 10: 共享组件 token 换肤与纯 CSS 交互规范

**What to build:** 所有共享组件统一由设计系统 token 驱动外观，并以纯 CSS 过渡提供一致的悬停/按下/切换反馈，明暗两态对比度达标且不回退任何无障碍与交互契约。覆盖 Wheel、WheelShare、同意条与页脚入口、工具内链导航；主次按钮分级、切换态高亮、输入与画布表面、结果区与提示色统一走 token，全屏背景随明暗主题；过渡统一 150–300ms ease-out 且遵循 `prefers-reduced-motion`。

**Blocked by:** 09 明暗主题激活与转盘扇区配色/对比度契约

**Status:** resolved

**Spec:** [UI 重设计 Spec](../spec.md)；决策依据 `issues/06-shared-components.md`

- [x] 主操作按钮取 `accent` / `on-accent`，次要按钮取 `card` / `card-foreground` + `border`；`aria-pressed="true"` 切换态用 `primary` / `on-primary` 区分，`aria-pressed` 与可访问名称不变。
- [x] 输入、下拉、画布容器取 `card` + `border` + 圆角刻度，焦点环取 `ring`；结果与状态提示取 `card-foreground` / `muted-foreground`（错误态保持可辨识）；全屏模式硬编码白底改为 `background`。
- [x] WheelShare 卡片与分享确认提示用 card 表面与 `primary` 系提示色，替换原 amber；同意条与页脚仅换色，不改显隐逻辑与焦点顺序；内链导航沿用 token 化链接列表。
- [x] 所有过渡统一 150–300ms ease-out、hover 仅变背景/边框/阴影且无位移缩放；`prefers-reduced-motion: reduce` 下非必要过渡设为 none；不引入图标、SVG、GSAP 或脚本动画。
- [x] 保留全部 `aria-*`、44px 触控、`:focus-visible`、Large text 118% 与全屏能力；明暗两态文本与控件对比度均 ≥4.5:1；不改组件内部 DOM/脚本行为，现有 Playwright/Vitest 契约不回退。

## Comments

- `src/styles/global.css` 新增 `@layer components` 共享 token 组件类：`btn-primary`（`--color-accent` / `--color-on-accent`）、`btn-secondary`（`--color-card` / `--color-card-foreground` / `--color-border`，`aria-pressed="true"` 切到 `--color-primary` / `--color-on-primary`）、`field-control`（card + border + `--radius-md` + `1rem` 字号，随 Large text 缩放）、`card-surface`（card + border + `--radius-lg` + `--shadow-sm`）、`tool-link`（浅色 `--color-accent`、暗态 `--color-primary`，当前页字重 600，44px 触控）。过渡统一 150ms（按钮/输入/链接）与 200ms（卡片）ease-out，hover 只改背景/边框/阴影；`prefers-reduced-motion: reduce` 下 `transition-property: none`；不新增图标/SVG/脚本动画。
- `Wheel.astro` / `WheelShare.astro` / `ConsentBanner.astro` / `ToolLinks.astro` 仅将硬编码 slate/amber/blue 类替换为 token 类与语义组件类，未改 DOM 结构、脚本与文案；全屏背景改 `var(--color-background)`，焦点环阴影改由 `--color-ring` 派生，分享区控件补 44px 触控，结果/状态提示改 `card-foreground` / `muted-foreground`。
- 对比度判断保留：ToolLinks 浅色用 `--color-accent`（对背景 4.86:1）、暗态用 `--color-primary`（8.25:1），避开暗态 accent（3.62:1）与浅色 primary（2.64:1）；次要按钮 hover 用 `--color-muted` 背景（card-foreground 对比 6.47 / 13.4:1）。`Load shared wheel` 作为提示内主确认操作取 `btn-primary`，其余分享/导入导出/同意条按钮均为次要按钮。
- TDD：新增 `tests/e2e/shared-components-reskin.spec.ts` 12 个页面级用例（主次按钮、`aria-pressed` 切换、明暗两态输入/画布/结果/提示、焦点环、全屏背景、WheelShare 卡片与分享确认提示、同意条与页脚、内链导航、150–300ms ease-out 过渡与 hover 无位移、reduced-motion 禁用过渡），先确认 11 failed / 1 passed 的 RED，再实现转 GREEN。
- 全量验证（含 `CI=1`）：typecheck、Vitest 16 passed、check:licenses、build、Playwright 75 passed 全绿；无新增依赖。
