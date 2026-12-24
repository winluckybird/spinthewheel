# 10: 纯画布投影全屏

**What to build:** 把全屏目标收敛为放大的画布与结果区，隐藏输入框与设置控件、去掉硬编码侧栏宽度，提供清晰的退出方式；与可见指针配合形成干净的课堂投屏视图，保留 44px 触控、`:focus-visible` 与明暗 ≥4.5:1 契约。不新增依赖。

**Blocked by:** 01 可见落点指针

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [x] 全屏时仅放大画布与结果区，输入框、设置按钮等非投影控件隐藏，无硬编码侧栏宽度。
- [x] 全屏下可见指针与结果清晰可读，明暗两态背景与 token 一致，退出全屏后恢复原布局与焦点。
- [x] 退出全屏控件满足 44px 触控、`:focus-visible` 与稳定可访问名称；`aria-pressed` 状态语义不变。
- [x] 复用现有全屏实现与投影事件，不新增依赖或外部请求。
- [x] Playwright 页面级断言全屏内容、退出与无障碍契约；现有全屏/投影用例不回退。

## Comments

合并 `cindy/wheel-experience-optimization` 后完成。全屏布局改为单列居中、画布 `min(80vh, 100%)` 正方形放大，隐藏输入框/操作按钮/设置/历史/存储提示，仅保留画布、可见落点指针、放大结果区与右上角固定 `Fullscreen` 切换按钮（稳定可访问名称、`aria-pressed`、44px、`:focus-visible`、`title` 提示退出）。退出时恢复原两栏布局并把焦点还给切换按钮，继续复用 `root.requestFullscreen()` 与 `projector_mode` 事件。新增 2 条 Playwright 页面级断言并调整 `shared-components-reskin.spec.ts` 在明暗两态下分别进出全屏（投影态隐藏主题下拉）。验证：`typecheck` / `npm test`（48 passed）/ `check:licenses` / `build` / `npm run e2e`（118 passed，E2E_PORT=4610）全绿。
