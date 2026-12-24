# 07: 公平性说明与浏览器内分布自检

**What to build:** 在页面提供本地随机性原理说明（CSPRNG 与加权映射），并允许用户在浏览器内运行多次抽样查看分布/卡方概览，把公平性做成可感知的信任资产。全部本地计算、零外部请求、无新增依赖；明确表述为「浏览器本地随机」，不暗示第三方可验证抽取服务。

**Blocked by:** None (can start immediately)

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [x] 页面有面向教师/学生的随机性说明，准确描述浏览器 `crypto.getRandomValues` 与权重映射，不夸大为第三方审计。
- [x] 用户可在浏览器内运行分布自检（多次抽样），看到各条目命中分布与卡方/偏差概览，过程不发送任何请求。
- [x] 自检复用引擎既有 CSPRNG 与加权映射逻辑，分布/卡方计算为纯函数并由 Vitest 覆盖。
- [x] 自检入口与结果符合 44px 触控、`:focus-visible`、明暗 ≥4.5:1、稳定可访问名称与禁用 JS 时静态 SEO 契约。
- [x] Playwright 页面级断言自检可运行且零外部请求、不破坏现有无障碍与视觉基线用例。

## Comments

- `src/lib/wheel-engine.ts` 导出 `secureRandom()` 与 `weightedPickIndex()`，引擎 `pickIndex()` 直接复用二者；`src/lib/wheel-fairness.ts` 新增纯函数 `runDistributionSelfTest()`，复用同一 CSPRNG 与加权映射，输出每项期望占比/命中数/偏差、卡方值、自由度与最大偏差。
- `src/components/FairnessCheck.astro` 集成到 `/en/`：静态说明与自检入口由 `src/content/copy/en.json` 提供，禁用 JS 时正文可见；点击自检通过既有 `wheel:request-config` / `wheel:config` 事件读取当前轮盘选项与权重，本地运行 10,000 次抽样并渲染分布表与卡方概览，明确表述为 browser-local randomness 且非第三方审计。不新增运行时依赖或外部请求。
- `src/styles/global.css` 与 `tests/e2e/support/helpers.ts` 将 `[data-fairness-root] button` 纳入 44px 触控契约。
- Vitest 新增 `tests/unit/wheel-fairness.test.ts`（5 个用例：均匀权重、加权映射、已知卡方worked example、零权重排除与非法输入）；Playwright 新增 `tests/e2e/fairness-check.spec.ts`（4 个页面级用例：禁用 JS 静态说明、10,000 抽样与零外部请求、当前选项权重生效、44px/焦点环/稳定名称/明暗对比度）。
- 全量本地闸门全绿：`typecheck`、`npm test`（21 passed）、`check:licenses`、`build`、`npm run e2e`（101 passed）；使用独立 `E2E_PORT=4337` 隔离其他 worktree 的共享 4321 开发服务器。
