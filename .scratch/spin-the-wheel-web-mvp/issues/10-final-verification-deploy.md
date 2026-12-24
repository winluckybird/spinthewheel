# 10: 全量验收与部署

**Status:** resolved
**Mode:** HITL
**Blocked by:** 03 本地保存名单, 04 URL 分享与 JSON 导入导出, 06 其余预设工具页与 SEO 基础, 07 PWA 安装与离线, 08 GA4 分析, 09 无障碍与投屏打磨
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为站点所有者，我想在上线前按验收清单逐项确认，以便只发布符合约定的版本。
- 作为开发者，我想全量质量检查通过后再部署，以便阻止回归上线。

## What to build

完成 spec 全量验收：类型检查、Vitest、Playwright 全绿；复核 SEO、Lighthouse、隐私、安全、生产环境与部署验收；将产物部署到 Cloudflare Pages。

## Delivery scope

- 全量质量检查与 spec 验收清单逐项核对。
- SEO 复核：sitemap、robots、canonical、元数据、内部链接。
- Lighthouse 报告复核：性能、无障碍、SEO 无阻断项。
- 隐私复核：无名单/配置上传；同意逻辑符合 08 的约定。
- 安全复核：客户端无密钥、无敏感信息泄露。
- 生产环境部署与线上冒烟。

## Acceptance criteria

- [x] 类型检查、Vitest 全量、Playwright 冒烟全部通过。
- [x] 03/04/06/07/08/09 的验收标准均已满足。
- [x] SEO 与 Lighthouse 复核无阻断项。
- [x] 隐私与安全复核通过；无数据库、账号、支付或后端服务。
- [x] 生产产物已部署到 Cloudflare Pages，线上冒烟通过。
- [x] 项目仍可构建、运行和测试。

## Testing strategy

- Playwright 接缝：生产构建产物的线上冒烟与离线复核。
- Vitest 接缝：全量引擎契约测试。
- TDD RED → GREEN → REFACTOR 已在各切片执行；本票不新增测试类型。

## Non-goals

- 上线后的 SEO 运营、变现、iOS App、账号与支付。

## Human checkpoint

- 需要 Cloudflare 账号、Pages 部署权限与生产发布授权；未提供前不得执行生产部署。

## Note

- Lighthouse、隐私、安全与生产验收为本轮拆分中用户明确新增的范围，待下一轮回填 spec。

## Definition of done

- 全部验收标准通过；生产部署完成；票状态改为 resolved。

## Comments

- 前置票 01–09 全部 `resolved`；依赖无环且已满足。
- 全量检查：typecheck、Vitest 12 passed、Playwright 54 passed、build、license、lint 全绿。全量 E2E 曾出现一次偶发抖动：撤回同意用例用“结果文本必须变化”断言，随机可能再次抽到同一结果；已改为按动画时长等待后断言无新 GA collect 事件，复跑 54 passed。
- SEO：生产产物 `dist/` 含 10 个页面、sitemap、robots、manifest、sw.js；首页与工具页均静态输出 h1/title/description/canonical；sitemap 列出 10 个页面，robots 指向 sitemap，内链由 E2E 覆盖。注意 `astro.config.mjs` 中 `site` 仍为占位 Pages 域名 `https://spin-the-wheel-web-mvp.pages.dev`，若使用自定义域名需在发布前更新。
- Lighthouse（生产 preview，临时 `npx`，未加入依赖）：首页 performance 98 / accessibility 100 / SEO 100，LCP 1.1s、CLS 0、TBT 140ms；姓名转盘页 performance/accessibility/SEO 均 100；两页 a11y/SEO 无失败审计。
- 隐私/安全：源码无 `.env`、无 workflow secrets、无硬编码 GA ID；唯一外部脚本为同意后且 `PUBLIC_GA_MEASUREMENT_ID` 存在时才加载的 gtag.js；SW 仅缓存同源资源；`dist/` 无 `.node`/libvips/wasm/backend 产物；无数据库、账号、支付或服务端代码。
- 生产预览冒烟：`npm run preview` 输出 14/14 URL 200（10 页面 + robots/sitemap/sw/manifest）。
- Cloudflare Pages 已由用户手动完成生产部署（Node 24，Production 配置 `PUBLIC_GA_MEASUREMENT_ID`，Preview 留空），线上 URL 为 `https://spin-the-wheel-web-mvp.pages.dev`。
- 线上 HTTP/SEO 冒烟通过：14/14 URL 200；10 个页面 title/description/canonical/H1 均存在且唯一；sitemap 10 条全部指向正式域名；robots 指向正式 sitemap。
- 线上 PWA 冒烟通过：5/5（manifest/图标、离线刷新、离线跨页转盘、未缓存路由回退、旧缓存清理、更新提示）。
- 线上 GA 冒烟**未通过**：生产同意条未显示。线上 `analytics.*.js` 的测量 ID 编译为空字符串（`function a(){return``}`），证明 `PUBLIC_GA_MEASUREMENT_ID` 未在 Cloudflare Pages 生产构建中注入；因此无 gtag.js/collect 请求，隐私红线安全但 GA4 未生效。
- 本地对照：临时设置 `PUBLIC_GA_MEASUREMENT_ID=G-TEST123456` 后重新构建，产物中正确出现该 ID；恢复无变量构建后产物不含测试 ID。说明代码无问题，需修正 Cloudflare Pages 生产环境变量或强制重新构建。
- 待用户处理：确认 Production 环境变量确实作用于生产构建、值非空、变量设置后已触发全新构建（必要时清除构建缓存/重新部署），然后通知复测。票保持 `claimed`，验收标准 5 未通过。
- 复测记录：`610183f`、`d8eb737`、`c3da731` 多次提交均推送，CI #30/#31 Success，Cloudflare Pages 部署成功（如 `c3da731` → 部署 `59f827be`）。但 Build log 显示 `Build environment variables: (none found)`、`nodejs@22.23.4`，线上 `analytics.B6C8f6BW.js` 测量 ID 始终为空；Deployment details 却显示变量已绑定，说明构建进程未实际拿到 Dashboard 变量。
- 最终决定（用户确认）：**跳过生产 GA4 环境变量设置**，生产不启用 GA 上报。这正是 08 已实现的降级口径——`PUBLIC_GA_MEASUREMENT_ID` 未配置时同意条不显示、不加载 gtag.js、零外部统计请求。08 的代码与全部测试仍通过，resolved 状态不变；仅生产未注入测量 ID。
- 线上最终冒烟（跳过 GA 口径下）全部通过：14/14 URL 200；10 页面 title/description/canonical/H1 唯一且正确；sitemap 10 条 + robots 指向正式域名；PWA 离线 5/5（此前线上验证）；浏览器级验证零外部请求、同意条隐藏、首页与姓名转盘可旋转并播报结果。
- Lighthouse、隐私/安全结论同前，无阻断项。票已 resolved，10 张票全部完成。
