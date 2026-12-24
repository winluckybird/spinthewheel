# 06: 赢家强调、轻量庆祝与会话结果历史

**What to build:** 抽中结果后提供清晰的赢家强调、纯 CSS/Canvas 轻量彩带与可选的结果朗读（`speechSynthesis`，受静音控制）；在当前会话内保留最近结果与每项计数以便回顾抽取过程。不跨设备、不持久化到云端、不新增依赖。

**Blocked by:** None (can start immediately)

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [x] 旋转停止后出现赢家强调与轻量彩带，纯 CSS/Canvas 实现、无新增依赖，且遵循 `prefers-reduced-motion`。
- [x] 可选结果朗读使用浏览器 `speechSynthesis`，与静音开关一致，不发起外部请求。
- [x] 会话内可见最近抽取结果与每项计数；刷新后按会话语义清空或按既定规则处理，不写入云端。
- [x] 赢家强调与彩带不遮挡控件、不破坏 44px 触控、`:focus-visible`、明暗对比度 ≥4.5:1 与 `role="status"` 播报契约。
- [x] Playwright 页面级断言结果强调与历史计数随抽取更新、朗读受静音门控、零外部请求；现有用例不回退。

## Comments

在 `Wheel.astro` 的结果 `<output>` 上于旋转停止时设置 `data-winner="true"`，由 `global.css` 以 `--color-primary` / `--color-on-primary` 强调（明暗对比度分别约 6.37:1 / 8.32:1），`data-winner` 与彩带在 `resetSelection()` 时清除。彩带采用 24 个纯 CSS 动画片段（`[data-wheel-confetti]` + `@keyframes wheel-confetti-fall`，仅用设计 token 配色，1350ms 后自动清理），`aria-hidden="true"`、`pointer-events: none`，`prefers-reduced-motion` 下完全不生成片段且禁用强调过渡；刻意使用 `div` 而非第二个 `canvas`，以保持现有 `[data-wheel-canvas] canvas` 单真源契约。结果朗读通过浏览器 `speechSynthesis` 触发，与现有 Mute 状态一致（静音时跳过并在切换静音时 `cancel()`），零外部请求。会话历史为组件闭包内内存 `recentResults`（最多 8 项、每项计数、最近优先），仅渲染到 `[data-wheel-history-list]`，不写 localStorage/云端、刷新即清空；不使用 `role="status"`，保持单一 `role="status"` + `aria-live="polite"` + `aria-atomic="true"` 播报契约与精确结果文本。新增 `tests/e2e/winner-feedback-and-history.spec.ts` 4 个页面级用例覆盖强调/彩带边界与 reduced-motion、静音门控与零外部请求、历史计数与明暗对比度及刷新清空。与 `cindy/wheel-experience-optimization` 合并时解决了 `Wheel.astro` / `global.css` 的 4 处冲突（保留可见指针与旋转行为配置），合并后 typecheck、Vitest（36）、check:licenses、build、Playwright（113）全部通过。
