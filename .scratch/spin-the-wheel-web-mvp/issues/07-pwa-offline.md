# 07: PWA 安装与离线

**Status:** claimed
**Mode:** AFK
**Blocked by:** 06 其余预设工具页与 SEO 基础
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为教师，我想把站点安装到主屏，以便像 App 一样快速打开。
- 作为网络不稳定的教室中的教师，我想断网时仍能打开已缓存工具页并转盘，以便课堂不中断。
- 作为站点所有者，我想新版本发布后旧缓存被清理并有更新提示，以便用户不会卡在旧版本。

## What to build

可安装 PWA；service worker 缓存工具页与静态资源；缓存版本管理、旧缓存清理与版本更新提示；真实浏览器离线可用。

## Implementation constraints

- Manifest：`start_url` 必须为 `/en/`，`scope` 必须为 `/`；不要从 `/` 启动，避免主屏图标多跳一次或在离线时卡在根路径 meta refresh。
- 图标：必须提供真实 PNG `192x192` 与 `512x512`，其中一个带 `purpose: "maskable"`；不得只放 SVG。
- 预缓存：覆盖全部 `/en/` 路由 HTML、JS/CSS bundle、转盘音效/字体资产（当前实现为 Web Audio 生成音、无字体文件，记录为空集合）；`sitemap.xml` 与 `robots.txt` 不参与导航回退。
- 缓存版本：本票 `Definition of done` 保持“无新增依赖”，因此不引入 `@vite-pwa/astro` 或 Workbox；必须把构建哈希写入 cache name，并在 `activate` 中清理旧缓存。禁止手写依赖脆弱内容哈希的静态 `sw.js`。
- 离线 E2E：Playwright 必须等待 Service Worker ready 后 `context.setOffline(true)`，刷新当前页、跨页切到另一个预设转盘页，并成功完成一次按钮旋转与结果播报；同时不得破坏现有 E2E/Vitest。

## Delivery scope

- Web app manifest 与安装入口。
- Service worker 缓存工具页、静态资源与引擎资源。
- 缓存版本策略、旧缓存清理、新版本可用提示。
- 离线回退与断网时的转盘可用性。

## Acceptance criteria

- [ ] 浏览器可识别并安装为 PWA。
- [ ] 在线访问过的工具页在断网后仍可打开并转盘。
- [ ] 发布新版本后，旧缓存被清理，用户看到更新提示。
- [ ] 离线验证在真实浏览器中完成，而非仅靠单测。
- [ ] 项目仍可构建、运行和测试。

## Testing strategy

- Playwright 接缝：安装识别、离线打开、旋转、版本更新与旧缓存清理。
- Vitest 接缝：不新增；沿用 02 的引擎契约。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- 消息推送、后台同步、原生 App、账号与云同步。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。
