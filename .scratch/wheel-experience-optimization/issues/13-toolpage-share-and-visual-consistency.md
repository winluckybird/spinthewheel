# 13: 工具页分享控件与视觉一致性修正

**What to build:** 把分享/导出/导入控件纳入共享工具页模板，使 9 个预设工具页与首页一致；修正错误/告警提示与常规 muted 提示不可辨识的问题；把 PWA 更新提示改用设计系统 token。零外部请求、无新增依赖，不破坏静态可抓取与禁用 JS 时正文可见。

**Blocked by:** 09 分享链接压缩、长度校验降级与配额错误分级

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`、`.scratch/ui-redesign/issues/10-shared-components-token-reskin.md`

- [x] 9 个预设工具页均提供分享链接、导出与导入 JSON 入口，行为与首页一致，且各页静态 SEO/canonical/禁用 JS 正文不回退。
- [x] 错误/告警提示与常规 muted 提示视觉可辨识（使用 token 化的错误/强调色或图标前缀），明暗两态均 ≥4.5:1。
- [x] PWA 更新提示改用设计系统 token，不再有硬编码配色。
- [x] 所有新增控件满足 44px 触控、`:focus-visible` 与稳定可访问名称；零外部请求、无新增依赖。
- [x] Playwright 页面级断言 9 页分享控件、错误态可辨识与 PWA 提示 token；现有全量用例不回退。

## Comments

- `src/components/ToolPage.astro` 引入共享 `WheelShare`（`wheelNamespace={preset.id}`），复用 `wheel:request-config` / `wheel:apply-config` 事件总线使 9 个预设工具页与首页同样具备复制分享链接、导出 JSON、下载 JSON 与导入 JSON；页面 canonical、标题、描述与无 JS 静态正文均未回退。
- 复用 ticket 09 的 `data-status-kind="error"` 与 `--color-destructive` / `--color-on-destructive` token 化状态样式（明暗两态 4.87:1 / 4.98:1），并在 `WheelShare.astro` 补全剪贴板不可用告警、`FairnessCheck.astro` 补全自检告警的错误态标记；`Wheel.astro` 配额错误已带该标记。
- `PwaRegistration.astro` 将 `bg-slate-900 text-white` 替换为 `card-surface border-primary` + `btn-primary` token 组件，`global.css` 为 `[data-pwa-update] button` 补 44px 触控；保留 `:focus-visible` 焦点环与 `role="status"`。
- TDD：新增 `tests/e2e/toolpage-share-and-visual-consistency.spec.ts` 7 个页面级用例（9 页分享/导出/下载/导入与零外部请求、静态 SEO/canonical/无 JS 正文、分享与配额/告警错误态明暗对比、PWA token 与触控焦点），先 RED 后 GREEN；`touchTargets` 助手支持可选 `scope` 以精确断言全屏态仅剩轮盘内退出控件。
- 全量验证：typecheck、Vitest 62 passed、check:licenses、build、Playwright 133 passed 全绿；无新增依赖与外部请求。
