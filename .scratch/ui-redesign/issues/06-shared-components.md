# 06: 共享组件视觉与交互规范决策

**Type:** grilling
**Status:** resolved
**Blocked by:** 01 设计系统基线（Design System Baseline）, 02 转盘扇区配色与对比度决策

## Question

确定共享组件的视觉与纯 CSS 交互规范：`Wheel`（按钮/输入/结果区/全屏与大字体）、`WheelShare`（分享/导入导出/同意提示）、同意条与页脚入口、`ToolLinks` 导航。须遵守「纯 CSS 过渡、无图标、不新增 SVG、遵循 `prefers-reduced-motion`」，并保留 44px 触控、`:focus-visible`、稳定可访问名称与 `aria-pressed` 状态。

## Answer

用户一轮 grilling 全盘采纳推荐：**四个共享组件仅做 token 换肤 + 纯 CSS 过渡，不改内部 DOM/脚本行为、不新增图标/SVG/GSAP/依赖，无障碍与测试契约零回退**。

**按钮 token 映射（Wheel / WheelShare / ConsentBanner 统一）**
- 主操作（Spin）：`--color-accent` / `--color-on-accent`；次要按钮（Apply/Clear/Mute/Fullscreen/Large text/Remove winner/分享与导入导出/Accept/Decline）：`--color-card` / `--color-card-foreground` + `--color-border`。
- 圆角 `--radius-md`、min-height 44px；`aria-pressed="true"` 切换态（Mute/Fullscreen/Large text）用 `--color-primary` / `--color-on-primary` 背景区分，`aria-pressed` 与可访问名称不变。

**输入 / 画布 / 结果区 / 提示 / 全屏映射**
- 选项与分享 textarea、Theme 下拉：`--color-card` + `--color-border` + `--radius-md` + 16px 字体，焦点环 `--color-ring` 3px。
- canvas 容器：`--color-card` / `--color-border` / `--radius-lg`；扇区配色仍由 02 的 `WheelEngine` 色板负责，不改。
- 结果 `<output>`：`--color-card-foreground` + `--font-body`；存储/分享状态提示用 `--color-muted-foreground`（错误态维持可辨识）。
- `global.css` 全屏模式硬编码白底改为 `--color-background`，随明暗主题。

**WheelShare / ConsentBanner / ToolLinks**
- `WheelShare` 卡片与分享确认提示（Load shared wheel / Keep my wheel）：card 表面 + `--color-border` / `--radius-lg` / `--shadow-sm`，提示色用 `--color-primary` 系替代 amber。
- `ConsentBanner` 与页脚：按 04 的 token 化底部非阻塞条，仅换色，不改显隐逻辑与焦点顺序。
- `ToolLinks`：按 04 定稿的 token 化链接列表（`--color-border` / `--color-accent` / `--color-primary`）。

**纯 CSS 过渡与 reduced-motion**
- 统一 150–300ms ease-out（按钮 150ms、卡片 200ms），hover 仅变背景/边框/阴影、无位移缩放（card 可用 `--shadow-sm`→`--shadow-md`）。
- `@media (prefers-reduced-motion: reduce)` 下非必要 transition 设为 none；不引入图标、SVG、GSAP 或脚本动画。

**无障碍与状态保持**
- 保留全部 `aria-*`（`aria-pressed`、`aria-live`、`aria-atomic`、`role="status"`、`aria-describedby`、`aria-label`）、`:focus-visible` 焦点环（取 `--color-ring`）、44px 触控、`html.wheel-large-text` 118% 与全屏能力；明暗两态文本与控件对比度均 ≥4.5:1；不破坏现有 Playwright/Vitest 契约。

**实现指向（留待后续 `/to-tickets` → `/implement`，本票不改业务代码）**
- 在 `Wheel.astro`、`WheelShare.astro`、`ConsentBanner.astro`、`ToolLinks.astro` 与 `global.css` 中替换 Tailwind 硬编码为 token 类/变量；沿用 Playwright 页面级 + Vitest 引擎级接缝验证，不新增视觉回归依赖或测试接缝。
