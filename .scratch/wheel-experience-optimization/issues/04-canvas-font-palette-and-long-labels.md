# 04: 画布字体、相邻不同色色板与长标签保护

**What to build:** 把转盘扇区标签字体设为自托管 Inter 与页面字体一致；把 4 色循环色板改为按扇区数生成「相邻不同色」的纯函数色板，保证与标签色在明暗两态均 ≥4.5:1；对超长标签增加省略/换行与最小字号下限，避免无限缩小到不可读。全部零外部请求、无新增依赖。

**Blocked by:** None (can start immediately)

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`、`issues/02-wheel-palette-contrast.md`

- [x] 画布标签使用自托管 Inter，与页面 `--font-body` 一致，且仍零外部字体请求。
- [x] 色板按扇区数生成且任意相邻扇区不同色；明暗两态标签对比度均 ≥4.5:1。
- [x] 长标签（含接近 100 字符上限）以省略或换行呈现并保留可读最小字号，不缩至不可辨识；1000 选项等极端数量不导致布局崩溃。
- [x] 色板生成与标签适配为纯函数，扇区色板对比度只由 Vitest 纯函数核算、Playwright 不重复计算。
- [x] Playwright 页面级断言画布字体生效、相邻扇区不同色与落点可读性；现有对比度/token/无障碍用例不回退。

## Comments

- 新增 `src/lib/wheel-presentation.ts` 纯函数模块：`createSectorPalette` 按扇区数从明暗两套 8 色池生成相邻（含首尾）不同色的色板，并以决策色板 4 色开头；`formatWheelLabel` 折叠空白、按最小字号下限以省略号截断超长标签（含 Unicode 代理对安全），对超过 90 个扇区的极密转盘省略标签避免重叠；`resolveWheelLabelFont` 读取页面 `--font-body` 并回退到自托管 Inter 字体栈。
- `src/lib/wheel-engine.ts` 仅做局部接线：设置 `itemLabelFont`、在 `document.fonts.ready` 后重绘、按当前扇区数同步色板与标签、在 `setTheme` / `setLargeText` 时同步；`src/types/spin-wheel.d.ts` 补齐所用内核属性的本地类型声明，无新增依赖。
- `tests/unit/wheel-presentation.test.ts` 10 条纯函数用例校验相邻不同色、明暗两态 4.5:1 对比度、100 字符截断与最小字号、1000 扇区省略与字体栈；`tests/e2e/canvas-typography-and-palette.spec.ts` 4 条页面级用例校验画布 Inter 字体与零外部请求、明暗相邻扇区不同色、长标签最小字号与完整选项保留、1000 选项不崩溃。扇区对比度仅由 Vitest 核算，Playwright 不重复计算。
- 合并 `cindy/wheel-experience-optimization`（含可配置旋转行为）后全量本地闸门全绿：`typecheck`、`Vitest 29 passed`、`check:licenses`、`build`、`Playwright 104 passed`（原有 97 条用例无回退）；`src/lib/wheel-engine.ts` 合并冲突已按双份特性保留解决；`package.json` 无变更。
