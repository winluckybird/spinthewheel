# 12: 画布无障碍语义、键盘旋转与 no-repeat 播报

**What to build:** 为画布补充选项与当前索引的语义描述或等价文本通道，提供键盘旋转入口；开启 no-repeat 时不再禁用全部交互；一轮抽完重置时通过状态区播报。遵循稳定可访问名称、`role="status"` + `aria-live="polite"` + `aria-atomic="true"` 契约，不新增依赖。

**Blocked by:** 02 可配置旋转行为与快捷旋转, 11 CSV 导入、权重可视化与淘汰/累积模式

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`、`CODING_STANDARDS.md`

- [x] 画布或等价文本通道向辅助技术暴露选项列表与当前索引，不破坏 `role="img"` 与 `aria-describedby` 关系。
- [x] 用户可仅用键盘完成旋转（不依赖指针设备），开启 no-repeat/淘汰模式后键盘与画布交互仍可用。
- [x] 一轮抽完静默重置时通过状态区播报，结果文本、可见位置与播报一致；切换按钮保持稳定可访问名称。
- [x] 44px 触控、`:focus-visible` 3px 焦点环、明暗 ≥4.5:1、禁用 JS 静态内容可见全部保留。
- [x] Playwright 页面级断言键盘旋转、语义暴露与重置播报；现有无障碍与结果播报用例不回退。

## Comments

Added a pure `formatWheelA11ySummary(options, currentIndex)` in `src/lib/wheel-presentation.ts` that renders numbered options, the 1-based current index and label, and a `Ctrl+Enter` hint. `Wheel.astro` renders it server-side into an `sr-only` `[data-wheel-a11y-summary]` live region (`aria-live="polite"` / `aria-atomic="true"`) and links it from the canvas via `aria-details`, leaving the existing `role="img"`, `aria-label="Random selection wheel"` and `aria-describedby={resultId}` contract untouched. The component keeps the summary in sync with options, elimination removals, round resets and the winning label resolved against the current option list.

Added `onRoundReset` to `WheelEngine` (`src/lib/wheel-engine.ts`), fired only when a no-repeat round exhausts all options and silently rebuilds the candidate list. `Wheel.astro` uses a single `role="status"` + `aria-live="polite"` + `aria-atomic="true"` output region to announce `New round: all options drawn. <winner>` (so result text, visible pointer sector and announcement agree) and `Elimination round reset — all options restored. Choose options and spin` on elimination round reset. `setNoRepeat` still disables spin-wheel's pointer drag so no-repeat picks cannot bypass `pickIndex()` (preserving the existing drag regression contract), while canvas click, Spin button and `Ctrl+Enter` remain fully interactive — now covered by page-level assertions under both no-repeat and elimination modes.

Verified locally after merging `cindy/wheel-experience-optimization` (including ticket 13, clean merge): `npm run typecheck`, `npm test` (94 passed, incl. new pure summary and `onRoundReset` cases), `npm run check:licenses`, `npm run build`, `npm run e2e` (146 passed on isolated `E2E_PORT=4347`, incl. 3 new page-level cases in `tests/e2e/canvas-a11y-and-announcements.spec.ts`). No new dependencies, external requests, test seams or visual regression baselines.
