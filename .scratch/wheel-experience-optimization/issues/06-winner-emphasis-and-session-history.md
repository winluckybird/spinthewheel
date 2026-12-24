# 06: 赢家强调、轻量庆祝与会话结果历史

**What to build:** 抽中结果后提供清晰的赢家强调、纯 CSS/Canvas 轻量彩带与可选的结果朗读（`speechSynthesis`，受静音控制）；在当前会话内保留最近结果与每项计数以便回顾抽取过程。不跨设备、不持久化到云端、不新增依赖。

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [ ] 旋转停止后出现赢家强调与轻量彩带，纯 CSS/Canvas 实现、无新增依赖，且遵循 `prefers-reduced-motion`。
- [ ] 可选结果朗读使用浏览器 `speechSynthesis`，与静音开关一致，不发起外部请求。
- [ ] 会话内可见最近抽取结果与每项计数；刷新后按会话语义清空或按既定规则处理，不写入云端。
- [ ] 赢家强调与彩带不遮挡控件、不破坏 44px 触控、`:focus-visible`、明暗对比度 ≥4.5:1 与 `role="status"` 播报契约。
- [ ] Playwright 页面级断言结果强调与历史计数随抽取更新、朗读受静音门控、零外部请求；现有用例不回退。
