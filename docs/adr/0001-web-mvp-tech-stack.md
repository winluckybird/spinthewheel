# Web MVP 技术栈：静态优先、本地优先、无后端

Spin the Wheel 的 Web MVP 采用 Astro 静态站 + TypeScript + Tailwind CSS，每个工具输出独立静态页并共享一个基于 MIT `spin-wheel` 的转盘封装；名单与配置保存在 localStorage，通过 URL 分享，部署到 Cloudflare Pages，MVP 包含可安装 PWA 与离线 shell，预留 i18n 结构但首发仅英文，分析用 GA4 直接 gtag，测试基线为 TS strict + Vitest + Playwright。决定不做原生 iOS App、账号、支付与 GTM。

原因：新站需要从零获取自然搜索流量，静态 HTML 首屏与独立路由比 SPA 更利于抓取；竞品 wheelofnames.com 的 Vue 3 + Quasar SPA 是其在拥有品牌流量后的规模选择，不应照抄。本地存储 + 离线 + 无账号同时降低了成本与学生数据合规风险，并构成与免费网页竞品的差异化。

## Considered Options

- **Vue 3 + Quasar SPA（竞品栈）**：交互生态成熟，但首屏依赖客户端渲染、运行时与追踪成本更高；已被否决。
- **Next.js**：SSR 运行时对这类纯浏览器工具站是负担；已被否决。
- **自研 Canvas/SVG 转盘引擎**：工期更长且不形成壁垒；已被否决。
- **Howler.js + Font Awesome + GTM**：外部依赖与请求，与隐私定位冲突；已被否决。

## Consequences

- 新增工具页必须保持静态可抓取，不能用 query 参数替代路由。
- 转盘引擎仅通过项目内薄封装暴露给页面，避免业务逻辑散落在各工具页。
- iOS、账号、支付、长期 SEO 运营属于后续 effort，本 ADR 不构成它们的启动许可。
- 详细决策过程见 `.scratch/spin-the-wheel-tech-stack/map.md` 及其 8 张决策票。
