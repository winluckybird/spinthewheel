# 13: 工具页分享控件与视觉一致性修正

**What to build:** 把分享/导出/导入控件纳入共享工具页模板，使 9 个预设工具页与首页一致；修正错误/告警提示与常规 muted 提示不可辨识的问题；把 PWA 更新提示改用设计系统 token。零外部请求、无新增依赖，不破坏静态可抓取与禁用 JS 时正文可见。

**Blocked by:** 09 分享链接压缩、长度校验降级与配额错误分级

**Status:** ready-for-agent

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`、`.scratch/ui-redesign/issues/10-shared-components-token-reskin.md`

- [ ] 9 个预设工具页均提供分享链接、导出与导入 JSON 入口，行为与首页一致，且各页静态 SEO/canonical/禁用 JS 正文不回退。
- [ ] 错误/告警提示与常规 muted 提示视觉可辨识（使用 token 化的错误/强调色或图标前缀），明暗两态均 ≥4.5:1。
- [ ] PWA 更新提示改用设计系统 token，不再有硬编码配色。
- [ ] 所有新增控件满足 44px 触控、`:focus-visible` 与稳定可访问名称；零外部请求、无新增依赖。
- [ ] Playwright 页面级断言 9 页分享控件、错误态可辨识与 PWA 提示 token；现有全量用例不回退。
