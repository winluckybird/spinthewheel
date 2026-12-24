# 09: 分享链接压缩、长度校验降级与配额错误分级

**What to build:** 让分享在名单变长时仍可用：编码端先校验长度上限、超限即时提示并引导导出 JSON/本地文件，采用紧凑表示或压缩提升可承载名单量；同时把存储配额错误与普通提示区分开。保持 `#wheel=` 链接与 JSON 导入导出两条路径，零外部请求、无新增依赖。

**Blocked by:** 05 配置 schema v2、v1 迁移与偏好持久化

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [x] 复制分享链接前即校验编码长度，超限时给出明确提示并提供导出 JSON/文件的降级路径，不生成打不开的链接。
- [x] 分享编码采用紧凑表示或压缩，在同等链接长度下支持更多选项；解码端兼容旧链接并严格校验、给出可读警告。
- [x] 存储配额不足（`QuotaExceededError`）与普通存储不可用区分提示，可辨识且符合错误态可辨识要求。
- [x] 编解码、压缩与长度校验为纯函数由 Vitest 覆盖；零外部请求、无新增依赖。
- [x] Playwright 页面级断言长名单分享的提示与降级、旧链接可解码、配额错误可辨识；现有分享/JSON 用例不回退。

## Comments

Implemented compact/compressed share encoding in `src/lib/wheel-share.ts`: pure `compressShareBytes` / `decompressShareBytes` (12-bit LZW with strict truncation/corruption/size checks) and a binary compact v1 payload (`0x57` magic, distinct from legacy `{` JSON) with varint-labelled UTF-8 options and optional weights. `encodeConfigToHash` picks the shortest of legacy JSON, raw compact and LZW-compact representations, so existing `#wheel=` links decode unchanged and JSON exports stay byte-compatible with the v1 shape; `decodeConfigFromHash` routes by magic byte and validates both formats through `parseWheelConfig`. `validateShareHash` and `createShareLink` validate the final encoded link length before exposure and never return an undecodable link.

`src/lib/wheel-storage.ts` exports `isQuotaExceededError`, `QUOTA_EXCEEDED` and `UNAVAILABLE`; `withStore` distinguishes `QuotaExceededError` / `NS_ERROR_DOM_QUOTA_REACHED` from generic storage unavailability. `WheelShare.astro` uses `createShareLink` before copying, shows a readable error (`data-status-kind="error"`) with JSON export / `Download JSON` file fallback on over-limit configs, and never writes `#wheel=` into the output textarea. `Wheel.astro` marks storage warnings with `data-status-kind="error"`, styled in `src/styles/global.css` with destructive background / on-destructive text (≥4.5:1 in both themes), keeping normal hints muted.

Added 11 pure Vitest cases in `tests/unit/wheel-share.test.ts`, 3 quota-classification cases in `tests/unit/wheel-config.test.ts`, and 5 Playwright page-level cases in `tests/e2e/share-resilience-and-quota.spec.ts`. No new dependencies, external requests, test seams or visual regression baselines.

Merged `cindy/wheel-experience-optimization` (through `106676e`) with no conflicts. Verified locally: `npm run typecheck`, `npm test` (62 passed), `npm run check:licenses`, `npm run build`, `npm run e2e` (126 passed on isolated `E2E_PORT=4349`).
