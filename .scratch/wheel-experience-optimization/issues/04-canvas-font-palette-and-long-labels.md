# 04: 画布字体、相邻不同色色板与长标签保护

**What to build:** 把转盘扇区标签字体设为自托管 Inter 与页面字体一致；把 4 色循环色板改为按扇区数生成「相邻不同色」的纯函数色板，保证与标签色在明暗两态均 ≥4.5:1；对超长标签增加省略/换行与最小字号下限，避免无限缩小到不可读。全部零外部请求、无新增依赖。

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`、`issues/02-wheel-palette-contrast.md`

- [ ] 画布标签使用自托管 Inter，与页面 `--font-body` 一致，且仍零外部字体请求。
- [ ] 色板按扇区数生成且任意相邻扇区不同色；明暗两态标签对比度均 ≥4.5:1。
- [ ] 长标签（含接近 100 字符上限）以省略或换行呈现并保留可读最小字号，不缩至不可辨识；1000 选项等极端数量不导致布局崩溃。
- [ ] 色板生成与标签适配为纯函数，扇区色板对比度只由 Vitest 纯函数核算、Playwright 不重复计算。
- [ ] Playwright 页面级断言画布字体生效、相邻扇区不同色与落点可读性；现有对比度/token/无障碍用例不回退。
