# 05: 配置 schema v2、v1 迁移与偏好持久化

**What to build:** 把本地配置从 v1 演进到 v2，纳入旋转行为、no-repeat 与大字模式等状态，并提供 v1 向后兼容读取与迁移；刷新后偏好保持一致。所有校验、迁移与存储为纯函数与本地 localStorage，零外部请求、无新增依赖。

**Blocked by:** 02 可配置旋转行为与快捷旋转

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [x] 配置 schema 升至 v2 并包含旋转行为、no-repeat、大字模式等字段；版本校验严格、拒绝非法值。
- [x] 旧 v1 配置可正常读取并平滑迁移到 v2，不丢失选项、主题与静音状态；损坏配置给出可读警告并回退。
- [x] 旋转设置、no-repeat、大字模式等偏好在刷新后恢复，与现有主题/静音恢复行为一致。
- [x] 解析、校验与迁移为纯函数，由 Vitest 覆盖；共享链接与 JSON 导入导出继续兼容既有格式。
- [x] Playwright 页面级断言偏好持久化与刷新恢复；现有存储/分享/无障碍用例不回退。

## Comments

Implemented `WheelConfigV1` / `WheelConfig` (v2) in `src/lib/wheel-storage.ts` with `CONFIG_VERSION = 2`, `LEGACY_CONFIG_VERSION = 1`, `DEFAULT_WHEEL_PREFERENCES`, `migrateWheelConfigV1`, `toLegacyWheelConfig` and strict `parseWheelConfig` reusing `SPIN_EASINGS` / `DEFAULT_SPIN_BEHAVIOR` from ticket 02. v1 configs are validated and migrated to v2 without losing options (including weights), theme or muted; unknown versions yield `OLD_VERSION_CONFIG`, malformed values yield `UNREADABLE_CONFIG`, and `StorageResult.migrated` lets `Wheel.astro` persist the migrated v2 shape on load. `createWheelStorage` stays localStorage-only.

`src/lib/wheel-share.ts` projects share hashes and JSON exports back to the compatible v1 shape (`toLegacyWheelConfig`) while accepting both v1 and v2 on decode/import, so existing share links and JSON contracts remain unchanged. `Wheel.astro` restores and saves `spinBehavior`, `noRepeat`, `largeText` alongside options/theme/muted, syncing the selects/checkbox/large-text toggle and engine on load and on `wheel:apply-config`. Updated the legacy unsupported-version fixture in `tests/e2e/share-and-json.spec.ts` from `version: 2` to `version: 99` since v2 is now a known schema.

Verified locally after merging `cindy/wheel-experience-optimization`: `npm run typecheck`, `npm test` (48 passed, incl. 12 new pure config/storage tests in `tests/unit/wheel-config.test.ts`), `npm run check:licenses`, `npm run build`, `npm run e2e` (112 passed on isolated `E2E_PORT=4335`, incl. 3 new page-level cases in `tests/e2e/config-schema-v2.spec.ts`). No new dependencies, external requests, test seams or visual regression baselines.
