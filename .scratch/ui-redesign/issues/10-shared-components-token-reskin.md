# 10: 共享组件 token 换肤与纯 CSS 交互规范

**What to build:** 所有共享组件统一由设计系统 token 驱动外观，并以纯 CSS 过渡提供一致的悬停/按下/切换反馈，明暗两态对比度达标且不回退任何无障碍与交互契约。覆盖 Wheel、WheelShare、同意条与页脚入口、工具内链导航；主次按钮分级、切换态高亮、输入与画布表面、结果区与提示色统一走 token，全屏背景随明暗主题；过渡统一 150–300ms ease-out 且遵循 `prefers-reduced-motion`。

**Blocked by:** 09 明暗主题激活与转盘扇区配色/对比度契约

**Status:** ready-for-agent

**Spec:** [UI 重设计 Spec](../spec.md)；决策依据 `issues/06-shared-components.md`

- [ ] 主操作按钮取 `accent` / `on-accent`，次要按钮取 `card` / `card-foreground` + `border`；`aria-pressed="true"` 切换态用 `primary` / `on-primary` 区分，`aria-pressed` 与可访问名称不变。
- [ ] 输入、下拉、画布容器取 `card` + `border` + 圆角刻度，焦点环取 `ring`；结果与状态提示取 `card-foreground` / `muted-foreground`（错误态保持可辨识）；全屏模式硬编码白底改为 `background`。
- [ ] WheelShare 卡片与分享确认提示用 card 表面与 `primary` 系提示色，替换原 amber；同意条与页脚仅换色，不改显隐逻辑与焦点顺序；内链导航沿用 token 化链接列表。
- [ ] 所有过渡统一 150–300ms ease-out、hover 仅变背景/边框/阴影且无位移缩放；`prefers-reduced-motion: reduce` 下非必要过渡设为 none；不引入图标、SVG、GSAP 或脚本动画。
- [ ] 保留全部 `aria-*`、44px 触控、`:focus-visible`、Large text 118% 与全屏能力；明暗两态文本与控件对比度均 ≥4.5:1；不改组件内部 DOM/脚本行为，现有 Playwright/Vitest 契约不回退。
