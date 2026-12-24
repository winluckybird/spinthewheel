# 01: 可见落点指针

**What to build:** 在转盘画布上叠加一个指向 `pointerAngle` 的可见指针，使用纯 DOM/CSS 几何形状与设计系统 token，随明暗两态换色且对比度达标；指针与引擎角度保持单一真源同步，让用户随时看清当前与最终落点。不引入 SVG 图标库、外部图片或新增运行时依赖。

**Blocked by:** None (can start immediately)

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [x] 画布顶部存在可见指针，位置与引擎 `pointerAngle` 一致；旋转停止时指针对准结果扇区。
- [x] 指针为纯 CSS/DOM 几何形状，无新增 SVG 图标、外部图片或运行时依赖；明暗两态使用 token 配色且对比度 ≥4.5:1。
- [x] 指针不遮挡选项交互、不破坏 44px 触控、`:focus-visible` 与画布 `role="img"` / `aria-describedby` 契约。
- [x] Playwright 页面级断言指针可见、随主题换色且落点与最终结果一致；现有全部用例不回退。

## Comments

在 `[data-wheel-canvas]` 内叠加纯 DOM/CSS 三角形指针（`[data-wheel-pointer]` 旋转容器 + `[data-wheel-pointer-tip]` 的 `clip-path` 几何），通过引擎新增只读 `getPointerAngle()` 驱动 `--wheel-pointer-angle`，与引擎 `pointerAngle` 保持单一真源；旋转停止时再次同步。配色使用 `--color-on-primary`（light）与 `--color-card-foreground`（dark），由 Vitest 读取 `tokens.json` 核算与全部扇区背景对比度均 ≥4.5:1（light 最低 14.63:1、dark 最低 8.32:1）。指针为 `aria-hidden="true"` 且 `pointer-events: none`，不新增焦点或触控目标，不改变画布 `role="img"` / `aria-describedby` 契约。Playwright 新增页面级断言覆盖可见性、主题换色以及沿指针方向采样落点扇区与结果文本一致；typecheck / Vitest / check:licenses / build / Playwright 全部通过。
