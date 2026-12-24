# 08: 多命名轮盘本地保存与切换

**What to build:** 在 localStorage 内支持保存多个命名转盘并随时切换，使不同班级/场景的名单互不覆盖；每个盘保留各自的选项、主题、静音与偏好设置。完全本地、零外部请求、无新增依赖，主题切换继续同步页面级 `data-theme`。

**Blocked by:** 05 配置 schema v2、v1 迁移与偏好持久化

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [x] 用户可新建、重命名、保存、切换与删除多个本地命名转盘；切换后选项与偏好正确加载，盘与盘之间互不覆盖。
- [x] 每个转盘独立保存选项、主题、静音与 v2 偏好；主题切换同步页面级 token 且单页内保持一致。
- [x] 现有单盘自动保存与 v1 数据可平滑升级为初始命名盘，不丢失用户数据。
- [x] 多轮盘管理符合 44px 触控、`:focus-visible`、稳定可访问名称与明暗 ≥4.5:1 契约；存储异常给出可读提示。
- [x] Playwright 页面级断言多盘创建/切换/刷新恢复与隔离；Vitest 覆盖多盘状态读写纯逻辑；现有用例不回退。

## Comments

在 `src/lib/wheel-storage.ts` 中新增纯状态逻辑（`NamedWheelCatalog` / `parseNamedWheelCatalog` / `createInitialWheelCatalog` / `addNamedWheel` / `renameNamedWheel` / `selectNamedWheel` / `deleteNamedWheel` / `updateNamedWheelConfig` / `createNamedWheelStorage`），命名轮盘清单存于 `spin-the-wheel:<namespace>:wheels`，并把当前激活盘的配置镜像到既有 `spin-the-wheel:<namespace>` 键，保证 v2 配置与 v1 迁移测试不回退。`Wheel.astro` 增加命名轮盘管理区（选择、名称输入、新建/重命名/保存/删除）并复用现有 token 控件与 `data-wheel-storage-status` 异常提示；切换与保存均同步页面级 `data-theme`。

验证：`npm run typecheck`、`npm test`（59 passed）、`npm run check:licenses`、`npm run build`、`npm run e2e`（125 passed，含新增 4 个页面级用例与 13 个新增 Vitest 用例）全部通过；已合并 `cindy/wheel-experience-optimization` 最新 tip（含 ticket 03/10），`Wheel.astro` 自动合并无需手工冲突解决。
