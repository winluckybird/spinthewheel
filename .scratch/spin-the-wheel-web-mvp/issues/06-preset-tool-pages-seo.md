# 06: 其余预设工具页与 SEO 基础

**Status:** ready-for-agent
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

- [ ] 每个工具页都是独立静态路由，禁用 JavaScript 时主要内容可见。
- [ ] 各页预设数据正确加载并可旋转出结果。
- [ ] sitemap 列出所有工具页；robots.txt 允许搜索引擎抓取。
- [ ] 每页有唯一标题、描述、Open Graph 与正确的 canonical。
- [ ] 首页与各工具页之间存在可用内部链接。
- [ ] 项目仍可构建、运行和测试。

## Testing strategy

- Playwright 接缝：逐页渲染、预设可用、元数据、canonical、内部链接。
- Vitest 接缝：仅沿用既有引擎契约，不为预设数据新增接缝。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- 长期 SEO 运营、付费推广、低质量批量页面、PWA（07）、GA4（08）、进阶无障碍（09）。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。
