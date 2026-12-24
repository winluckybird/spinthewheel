# 02: 可配置旋转行为与快捷旋转

**What to build:** 把硬编码的旋转时长、圈数与缓动暴露为可配置项并提供设置入口，支持点击画布与 `Ctrl+Enter` 快捷旋转；开启系统 `prefers-reduced-motion` 时显著缩短或跳过旋转动画且结果与播报仍一致。复用现有 Spin 流程与引擎 `spinToItem` 原语，不新增依赖。

**Blocked by:** None (can start immediately)

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [x] 用户可设置旋转时长、圈数与缓动（或方向），设置即时生效于下一次旋转。
- [x] 点击画布或按 `Ctrl+Enter` 可触发旋转，结果与现有 Spin 按钮路径一致；空选项时不产生错误结果。
- [x] `prefers-reduced-motion: reduce` 下旋转显著缩短或跳过，最终可见结果、状态文本与播报一致。
- [x] 不破坏稳定可访问名称、44px 触控、`:focus-visible` 与既有键盘/屏幕阅读器契约；不新增依赖或外部请求。
- [x] Playwright 页面级断言不同配置下旋转可完成、快捷键与 reduced-motion 行为正确，且确定性结果可被验证。

## Comments

Implemented via `normalizeSpinBehavior` / `resolveSpinBehavior` / `SPIN_EASINGS` and `setSpinBehavior` / `getSpinBehavior` in `src/lib/wheel-engine.ts`, still delegating animation to `spin-wheel`'s `spinToItem`. `Wheel.astro` adds a "Spin behavior" fieldset (duration / revolutions / easing / direction) placed after the Theme select to preserve the existing keyboard tab order, plus shared `spinWheel()` used by Spin button, canvas click (drag-filtered) and `Ctrl+Enter`. Under `prefers-reduced-motion: reduce`, duration and revolutions resolve to 0 so the wheel snaps to the engine-picked item and `onRest` still publishes the same result/status announcement.

Verified locally: `npm run typecheck`, `npm test` (19), `npm run check:licenses`, `npm run build`, `npm run e2e` (100 passed, including 3 new page-level cases in `tests/e2e/spin-behavior.spec.ts`). No new dependencies, external requests, config-schema changes or visual regression baselines.
