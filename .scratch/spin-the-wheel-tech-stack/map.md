# Wayfinder map: Spin the Wheel Web MVP 技术栈

Type: wayfinder:map

## Destination

一份 Web 版 Spin the Wheel MVP 的技术栈决策记录：确定框架、转盘引擎、页面结构、数据/部署、PWA、i18n、音效/图标/分析、测试基线。不包含实现代码。

## Notes

- 领域：仓库尚无 `GLOSSARY.md` 或 ADR，决策术语直接写在票与 ADR 中。
- 前置研究：`docs/research/2026-12-18-spin-the-wheel-opportunity.md`。
- 竞品指纹（已核实）：wheelofnames.com 使用 Vue 3 + Quasar（Vite 产物含 QBtn/QToggle chunk）与 GA4/GTM；本次不照抄该 SPA 栈。
- 所有决策均已通过 grilling 与用户逐项确认，写入票的 `## Answer` 与 ADR。

## Decisions so far

- [框架与渲染](issues/01-framework.md): Astro 静态站 + TypeScript + Tailwind CSS；交互用 island/原生 TS，不引 SPA 运行时
- [转盘引擎](issues/02-wheel-engine.md): 复用 MIT `spin-wheel`，项目内薄封装统一 API 与主题
- [页面结构](issues/03-page-structure.md): 每工具独立静态路由，共享引擎，预设数据用 JSON/Content Collections
- [数据与部署](issues/04-data-and-deployment.md): localStorage + URL 分享 + Cloudflare Pages，无数据库/账号/支付，GA4 直接 gtag
- [PWA 与离线](issues/05-pwa-offline.md): MVP 做可安装 PWA + 离线 shell
- [国际化结构](issues/06-i18n.md): 路由与文案层预留 i18n，首发仅英文
- [音效与图标](issues/07-assets-analytics.md): Web Audio 短音 + 内联 SVG/Lucide，不引 Howler.js / Font Awesome；不上 GTM
- [测试与质量基线](issues/08-testing.md): TS strict + Vitest（引擎/随机逻辑）+ Playwright（核心流程冒烟）

决策记录（汇总）：[ADR-0001 Web MVP 技术栈](../../docs/adr/0001-web-mvp-tech-stack.md)

## Not yet specified

- 决策树前沿已空。若进入实现阶段，需另开 effort 处理 SEO 页面清单、内容撰写、发布流程与验证实验。
- 随机公平性（使用 `crypto.getRandomValues`）、分享链接编码等属于实现细节，由实现阶段按工程规范决定，不另开票。

## Out of scope

- 原生 iOS App、账号体系、支付系统、GTM 标签管理、长期 SEO 运营。
- 引入 Howler.js、Font Awesome、Element UI、Ethers 等竞品清单中的依赖。
