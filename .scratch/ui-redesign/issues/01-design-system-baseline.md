# 01: 设计系统基线（Design System Baseline）

**Type:** task
**Status:** resolved
**Blocked by:** None

## Question

用 `ui-ux-pro-max` 按地图 `Notes` 中已锁定的决策（克制俏皮 / 橙 #F97316 + 蓝 #2563EB / 自托管 Inter / 纯 CSS 无图标 / 明暗两态）生成并持久化设计系统基线：`design-system/spin-the-wheel-web-mvp/MASTER.md` 与 `tokens.css`（`--tokens css --persist --output-dir <repo-root>`）。要求明暗两态色值、语义色 token、字号/间距/圆角/阴影刻度齐全，且满足对比度 ≥4.5:1。

## Answer

已用 `ui-ux-pro-max --design-system --persist --tokens css` 生成基线并对齐 8 项锁定决策，产物位于 `design-system/spin-the-wheel/`：
- `MASTER.md`：克制俏皮风格、明暗两态色表、字体/间距/圆角/阴影刻度、组件视觉方向、反模式与交付清单，并附「生成默认 → 锁定决策」对齐表。
- `tokens.json`：真源，含 `color.light`（16 项）、`color.dark`（16 项）、`font`、`space`、`radius`、`shadow`、`semantic`，JSON 校验通过。
- `tokens.css`：`:root` 浅色 + `[data-theme="dark"]` / `.dark` 暗色，共用字体与刻度变量。

关键对齐（生成默认与锁定决策的 5 处冲突均按锁定决策修正）：
1. Claymorphism → 克制俏皮（Minimalism 结构 + 圆角/柔和阴影/暖色点缀）。
2. Fredoka/Nunito + Google Fonts → 自托管 `Inter, system-ui, sans-serif`（零外部请求，OFL 许可）。
3. 仅浅色 → 补齐完整暗色 token 集。
4. SVG 图标规则 → 移除，纯 CSS 无图标。
5. Scroll-Triggered Storytelling 页面模式 → 标注不适用于工具站，采用 tool-first 布局。

WCAG 对比度核算（≥4.5:1）：浅色 foreground/background 6.88、on-primary 6.37、on-accent 5.17、muted-foreground/background 7.14、card-foreground/card 7.31；暗色分别为 17.89、8.27、5.17、12.61、14.90。转盘扇区与标签的对比度留待「转盘扇区配色与对比度决策」单独核算。

字体落地方式、`@font-face` 位置与 token 到 Tailwind 的映射留待「Token 落地映射与验收口径决策」。
