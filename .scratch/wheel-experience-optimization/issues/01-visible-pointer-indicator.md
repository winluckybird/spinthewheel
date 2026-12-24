# 01: 可见落点指针

**What to build:** 在转盘画布上叠加一个指向 `pointerAngle` 的可见指针，使用纯 DOM/CSS 几何形状与设计系统 token，随明暗两态换色且对比度达标；指针与引擎角度保持单一真源同步，让用户随时看清当前与最终落点。不引入 SVG 图标库、外部图片或新增运行时依赖。

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [ ] 画布顶部存在可见指针，位置与引擎 `pointerAngle` 一致；旋转停止时指针对准结果扇区。
- [ ] 指针为纯 CSS/DOM 几何形状，无新增 SVG 图标、外部图片或运行时依赖；明暗两态使用 token 配色且对比度 ≥4.5:1。
- [ ] 指针不遮挡选项交互、不破坏 44px 触控、`:focus-visible` 与画布 `role="img"` / `aria-describedby` 契约。
- [ ] Playwright 页面级断言指针可见、随主题换色且落点与最终结果一致；现有全部用例不回退。
