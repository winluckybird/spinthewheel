# 08: GA4 分析

**Status:** resolved
**Mode:** HITL
**Blocked by:** 02 首页转盘可旋转
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为站点所有者，我想看到页面浏览与旋转事件，以便判断哪些工具页有效。
- 作为注重隐私的用户，我想分析不上传名单或转盘配置，以便学生数据保持本地。

## What to build

共享分析模块，基于直接 gtag 上报页面浏览与旋转事件；覆盖后续所有工具页；不上传用户名单与转盘配置；按适用隐私要求处理同意。

## Delivery scope

- 共享分析模块：页面浏览与旋转事件上报。
- 通过页面模板/共享布局覆盖当前与后续工具页，不逐页复制代码。
- 事件载荷不包含名单、选项内容或转盘配置。
- 按适用地区与政策处理隐私同意；不引入 GTM。

## Acceptance criteria

- [x] 首页与已有工具页产生页面浏览事件；旋转产生关键事件。
- [x] 网络请求中不含名单、选项内容或转盘配置。
- [x] 隐私同意逻辑在需要时生效，用户拒绝后不发送分析事件。
- [x] 未引入 GTM；分析模块可被后续工具页复用。
- [x] 项目仍可构建、运行和测试。

## Testing strategy

- Playwright 接缝：真实浏览器断言事件请求与载荷、同意开关行为。
- Vitest 接缝：不新增；沿用 02 的引擎契约。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- GTM、广告像素、热力图、数据仓库、用户画像。

## Human checkpoint

- 需要 GA4 measurement ID、评估 ID 与隐私同意口径/适用地区要求，并提供给实现者。

## Note

- 隐私同意处理为本轮拆分中用户明确新增的范围，待下一轮回填 spec。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。

## Comments

- 人工检查点已关闭：测量 ID 仅从 `PUBLIC_GA_MEASUREMENT_ID` 注入，未配置时连同意条都不展示、不加载 gtag.js；隐私同意采用方案 A（默认不加载、底部非阻塞 Accept/Decline、记住选择、页脚 Privacy settings 可撤回）。
- `src/lib/analytics.ts` 为共享模块：事件名与参数白名单（`page_view` / `wheel_spin` / `preset_select` / `projector_mode`；`page_path` / `wheel_id` / `preset_id` / `enabled` / `count`），拒绝名单文本、配置与分享链接；同意后显式 `ad_storage` / `ad_user_data` / `ad_personalization = denied` 且 `allow_google_signals: false`。
- `ConsentBanner.astro` 通过 `BaseLayout` 覆盖所有页面；撤回时写回 `declined` 并设置 `window['ga-disable-<id>'] = true`，当前页面后续操作不再上报；按钮满足 44px 触控与 `:focus-visible`，同意条位于页面底部正常文档流，不遮挡转盘与主操作。
- `Wheel` 通过 `trackEvent` 上报脱敏 `wheel_spin` / `preset_select` / `projector_mode`，载荷仅含工具 ID、预设 ID、计数或布尔值；未引 GTM、未加依赖、Service Worker 仅缓存同源资源。
- TDD：先 RED（隐私辅助单测 3 例、浏览器验收 5 例）后 GREEN；最终 Vitest 12 passed、Playwright 54 passed、build、license、lint 全绿。E2E 对 gtag.js 与 collect 做本地桩化，验证未同意/无 ID 零请求、同意后 collect 查询串无 PII、撤回后无新事件。
- `code-review`（固定点 `3445feb`）发现并已修复：`preset_select` 无触发点（补 ToolPage apply 事件）、网络 PII 仅验 dataLayer（改为断言 collect 查询串）、测量 ID window 覆盖可用于生产（限制为 `import.meta.env.DEV` 的 E2E 注入，且请求本地桩化）、模块内重复上下文与命名不清（抽 `currentContext`、重命名 `global`/`commandTarget`）、共享触控样式与类型重复。另加固一条偶发抖动的 localStorage 断言。
- CI：#24（`5d2d730`）Success（1m11s）；#25（`acece09`）Success（1m34s）。票已 resolved。
