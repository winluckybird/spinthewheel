# 11: CSV 导入、权重可视化与淘汰/累积模式

**What to build:** 支持 CSV/多行粘贴导入并去重、标签输入增加 trim 与行数上限校验；提供可视化查看/调整每项权重；把现有 no-repeat 与 remove winner 泛化为淘汰模式（抽中后移除）与累积模式（统计每项抽中次数），并展示累计计数。保留既有预设页默认行为，零外部请求、无新增依赖。

**Blocked by:** 05 配置 schema v2、v1 迁移与偏好持久化, 06 赢家强调、轻量庆祝与会话结果历史

**Status:** ready-for-agent

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [ ] 支持粘贴或导入 CSV/多行名单并去重，标签自动 trim、非法行与超行数上限给出可读提示。
- [ ] 用户可可视化查看与调整每项权重，与既有 `label|weight` 文本格式双向一致。
- [ ] 淘汰模式抽中后移除对应项，累积模式累加每项抽中次数并在结果区展示；两种模式与既有 no-repeat/remove winner 行为一致或明确迁移。
- [ ] 导入解析、去重与模式逻辑为纯函数由 Vitest 覆盖；不破坏确定性抽取与既有引擎契约。
- [ ] Playwright 页面级断言导入去重、权重调整与两种模式行为；44px 触控、`:focus-visible`、明暗对比度与现有用例不回退。
