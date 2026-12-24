# 07: 公平性说明与浏览器内分布自检

**What to build:** 在页面提供本地随机性原理说明（CSPRNG 与加权映射），并允许用户在浏览器内运行多次抽样查看分布/卡方概览，把公平性做成可感知的信任资产。全部本地计算、零外部请求、无新增依赖；明确表述为「浏览器本地随机」，不暗示第三方可验证抽取服务。

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [ ] 页面有面向教师/学生的随机性说明，准确描述浏览器 `crypto.getRandomValues` 与权重映射，不夸大为第三方审计。
- [ ] 用户可在浏览器内运行分布自检（多次抽样），看到各条目命中分布与卡方/偏差概览，过程不发送任何请求。
- [ ] 自检复用引擎既有 CSPRNG 与加权映射逻辑，分布/卡方计算为纯函数并由 Vitest 覆盖。
- [ ] 自检入口与结果符合 44px 触控、`:focus-visible`、明暗 ≥4.5:1、稳定可访问名称与禁用 JS 时静态 SEO 契约。
- [ ] Playwright 页面级断言自检可运行且零外部请求、不破坏现有无障碍与视觉基线用例。
