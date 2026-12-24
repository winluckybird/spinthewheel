# 05: 配置 schema v2、v1 迁移与偏好持久化

**What to build:** 把本地配置从 v1 演进到 v2，纳入旋转行为、no-repeat 与大字模式等状态，并提供 v1 向后兼容读取与迁移；刷新后偏好保持一致。所有校验、迁移与存储为纯函数与本地 localStorage，零外部请求、无新增依赖。

**Blocked by:** 02 可配置旋转行为与快捷旋转

**Status:** ready-for-agent

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [ ] 配置 schema 升至 v2 并包含旋转行为、no-repeat、大字模式等字段；版本校验严格、拒绝非法值。
- [ ] 旧 v1 配置可正常读取并平滑迁移到 v2，不丢失选项、主题与静音状态；损坏配置给出可读警告并回退。
- [ ] 旋转设置、no-repeat、大字模式等偏好在刷新后恢复，与现有主题/静音恢复行为一致。
- [ ] 解析、校验与迁移为纯函数，由 Vitest 覆盖；共享链接与 JSON 导入导出继续兼容既有格式。
- [ ] Playwright 页面级断言偏好持久化与刷新恢复；现有存储/分享/无障碍用例不回退。
