# 06: 其余预设工具页与 SEO 基础

**Status:** resolved
**Mode:** AFK
**Blocked by:** 05 姓名转盘工具页与可复用模板
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为用户，我想用是/否转盘做快速决策，以便减少犹豫时间。
- 作为教师，我想用数字、字母、国家、动物、颜色、课堂转盘做教学活动，以便覆盖多门课程。
- 作为搜索引擎用户，我想每个工具都有独立可抓取页面，以便直接落到相关工具。
- 作为站点访问者，我想分享页面时看到正确预览，以便分享更有效。

## What to build

在 05 的模板与预设数据结构上，批量交付其余工具页，并补齐站点级 SEO 基础：Sitemap、robots.txt、canonical、独立元数据与内部链接。

## Delivery scope

- 是/否、数字（含 1-10 与 1-100）、字母、国家、动物、颜色、课堂等独立静态路由。
- 结构化预设数据驱动各页面；不复制页面代码。
- sitemap.xml 与 robots.txt；每页 canonical 与独立标题/描述/Open Graph。
- 工具页之间的内部链接，形成可导航的工具集合。

## Acceptance criteria

- [x] 每个工具页都是独立静态路由，禁用 JavaScript 时主要内容可见。
- [x] 各页预设数据正确加载并可旋转出结果。
- [x] sitemap 列出所有工具页；robots.txt 允许搜索引擎抓取。
- [x] 每页有唯一标题、描述、Open Graph 与正确的 canonical。
- [x] 首页与各工具页之间存在可用内部链接。
- [x] 项目仍可构建、运行和测试。

## Testing strategy

- Playwright 接缝：逐页渲染、预设可用、元数据、canonical、内部链接。
- Vitest 接缝：仅沿用既有引擎契约，不为预设数据新增接缝。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- 长期 SEO 运营、付费推广、低质量批量页面、PWA（07）、GA4（08）、进阶无障碍（09）。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。

## Comments

- 前置检查：Q6/ADR/Spec 均要求 `/en/` 前缀 + 英文 JSON 文案、首发仅英文；`/en/name-wheel/` 无冲突。05 原模板尚不足以批量生成，06 将页面抽象为 `ToolPage` + `[slug]` 动态路由 + 结构化预设注册表。
- 动画一致性修复：按钮旋转结果改由 `onRest` 在视觉停止时发布，音效与 `aria-live` 播报随之同步；拖拽仍走 `onRest` 的 `getCurrentIndex()`，不重复开启时禁用交互以避免绕过公开契约。headless 无法稳定复现第三方拖拽惯性，按代码路径与按钮旋转共用 `onRest` 验证。
- 新增 8 个预设工具页（yes/no、1-10、1-100、字母、国家、动物、颜色、课堂）并由同一 `[slug].astro` 生成；删除原 `name-wheel.astro`，避免重复路由。每页使用 `preset.id` 作为独立 localStorage 命名空间。
- 新增 `ToolLinks` 共享内链组件、`sitemap.xml.ts`、`robots.txt.ts`；`BaseLayout` 统一输出 canonical 与 `og:url`；站点地址设为 Cloudflare Pages 默认域名 `https://spin-the-wheel-web-mvp.pages.dev`，避免臆造自定义域名。
- 工具页 `h1`、标题、描述迁入 `src/content/copy/en.json`，符合 i18n 文案层预留；`toolPath()` 统一路由规则，避免路径重复。
- TDD：先以 14 个 Playwright 用例确认 RED（新路由 404、canonical/sitemap/robots/内链缺失），再实现转 GREEN；Vitest 仍只沿用既有引擎契约，未新增测试接缝。
- 已验证：`npm run typecheck`、`npm test`（8 passed）、`npm run build`、`npm run check:licenses`、`npm run e2e`（37 passed）全绿；lints 0 errors / 0 warnings；无新增依赖。
- `code-review`（固定点 `af7758c`）发现并已修复：工具页文案未进入 JSON 文案层、标题公式与路由规则重复、canonical 可选与实际必填不一致。判断保留：测试夹具镜像元数据作为独立期望值；根路径重定向为既有配置，非本票新增。站点 origin 原以 `import.meta.env.SITE` 表达，放行前已统一改为端点从 `Astro.site` 派生。
- CI：run #14（`64ae103`）因 CI 未生成 `.astro/types.d.ts` 导致 `import.meta.env` 类型错误；新增 `src/types/env.d.ts` 后 run #15（`09d5116`）**Quality checks success**。提交：`99aa8ad`、`64ae103`、`09d5116`。
- 放行前复核补强：`sitemap.xml.ts` 与 `robots.txt.ts` 改为从 `Astro.site` 派生 URL，删除仅为 `import.meta.env` 添加的 `src/types/env.d.ts`；`dist/sitemap.xml`、`dist/robots.txt` 与页面 canonical/og:url 抽检均为同一 origin 与 `/en/slug/` 规则。根路径 `/` 由既有静态 meta refresh 重定向，带 `noindex` 且 canonical 指向 `/en/`，未进入 sitemap，无冲突。
- SEO 正文：9 个工具页各补 `intro` 与 `useCases` 两段独立静态文案并写入 `en.json`，Playwright 断言可见且唯一；Vitest 新增 `tests/unit/presets.test.ts` 遍历 `toolPresets` 校验五个文案字段非空，兜底 `as CopyKey`。Spec/票面只要求 Open Graph 元数据，未要求 `og:image` 或 Twitter Card，记录为后续票项，不属于 06 漏项。
- 交互回归：新增 Playwright 用例验证不重复模式下尝试拖拽后按钮旋转仍正常；headless 下拖拽惯性仍不作稳定性断言。
- 全量复验：`typecheck`（含模拟 CI 无 `.astro/types.d.ts` 环境）、Vitest 9 passed、Playwright 39 passed、`build`、`check:licenses` 全绿，lints 0。
- 本票状态保持 resolved；放行复核完成后推送收尾提交，等待下一轮确认。
