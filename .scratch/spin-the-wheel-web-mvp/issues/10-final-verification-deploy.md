# 10: 全量验收与部署

**Status:** ready-for-agent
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

- [ ] 类型检查、Vitest 全量、Playwright 冒烟全部通过。
- [ ] 03/04/06/07/08/09 的验收标准均已满足。
- [ ] SEO 与 Lighthouse 复核无阻断项。
- [ ] 隐私与安全复核通过；无数据库、账号、支付或后端服务。
- [ ] 生产产物已部署到 Cloudflare Pages，线上冒烟通过。
- [ ] 项目仍可构建、运行和测试。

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
