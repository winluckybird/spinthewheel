# 11: CSV 导入、权重可视化与淘汰/累积模式

**What to build:** 支持 CSV/多行粘贴导入并去重、标签输入增加 trim 与行数上限校验；提供可视化查看/调整每项权重；把现有 no-repeat 与 remove winner 泛化为淘汰模式（抽中后移除）与累积模式（统计每项抽中次数），并展示累计计数。保留既有预设页默认行为，零外部请求、无新增依赖。

**Blocked by:** 05 配置 schema v2、v1 迁移与偏好持久化, 06 赢家强调、轻量庆祝与会话结果历史

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [x] 支持粘贴或导入 CSV/多行名单并去重，标签自动 trim、非法行与超行数上限给出可读提示。
- [x] 用户可可视化查看与调整每项权重，与既有 `label|weight` 文本格式双向一致。
- [x] 淘汰模式抽中后移除对应项，累积模式累加每项抽中次数并在结果区展示；两种模式与既有 no-repeat/remove winner 行为一致或明确迁移。
- [x] 导入解析、去重与模式逻辑为纯函数由 Vitest 覆盖；不破坏确定性抽取与既有引擎契约。
- [x] Playwright 页面级断言导入去重、权重调整与两种模式行为；44px 触控、`:focus-visible`、明暗对比度与现有用例不回退。

## Comments

合并 `cindy/wheel-experience-optimization` 后完成。新增纯函数模块 `src/lib/wheel-import.ts`（CSV/多行/可选表头/引号字段解析、trim、大小写不敏感去重、1000 行上限、100 字符标签上限、可读行号告警、权重编辑）与 `src/lib/wheel-modes.ts`（normal/elimination/accumulation 状态迁移、每轮重置、累计计数摘要）。`Wheel.astro` 增加 import 文本区与「Import list」按钮、权重逐项数字输入列表（与 `label|weight` 文本框双向同步并持久化）、Action mode 选择器（Elimination 抽中后移除并可重置整轮，Accumulation 累加每项抽中次数并展示在结果区），同时完整保留 `name-wheel` 预设页 `No repeat` 与 `Remove winner` 默认行为。`global.css` 增加告警色明暗 token 区分（≥4.5:1）。未改动 config schema v2 与引擎契约，模式为会话态，零外部请求与新增依赖。验证：`typecheck` / `npm test`（90 passed）/ `check:licenses` / `build` / `npm run e2e`（136 passed，E2E_PORT=4332）全绿。
