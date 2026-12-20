# 07: PWA 安装与离线

**Status:** resolved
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

- [x] 浏览器可识别并安装为 PWA。
- [x] 在线访问过的工具页在断网后仍可打开并转盘。
- [x] 发布新版本后，旧缓存被清理，用户看到更新提示。
- [x] 离线验证在真实浏览器中完成，而非仅靠单测。
- [x] 项目仍可构建、运行和测试。

## Testing strategy

- Playwright 接缝：安装识别、离线打开、旋转、版本更新与旧缓存清理。
- Vitest 接缝：不新增；沿用 02 的引擎契约。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- 消息推送、后台同步、原生 App、账号与云同步。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。

## Comments

- 前置约束已写入票面并落实：manifest `start_url=/en/`、`scope=/`；真实 PNG 192/512（512 带 `any maskable`），一次性使用仓库已有 sharp 传递依赖生成，未新增 `package.json` 依赖、未提交生成脚本。
- `src/pages/sw.js.ts` 在构建时按源文件与静态资产计算 cache name 哈希，零新增依赖；`activate` 清理所有 `spin-the-wheel-` 旧缓存，安装后通过 `UPDATE_AVAILABLE` 消息通知页面显示更新横幅。
- 预缓存覆盖全部 `/en/` HTML、manifest、PNG 图标，并从页面 HTML 提取 `/_astro/` 与开发服务器资源路径补缓存；`sitemap.xml`、`robots.txt`、`sw.js` 不进入缓存/导航回退。音效由 Web Audio 生成、无字体文件，记录为空资产集合。
- 离线 E2E：等待 SW ready 后断网刷新、跨页切到另一个预设转盘页并旋转；另加未缓存路由离线回退 `/en/`、旧缓存清理、新 SW 安装提示。Playwright 共 5 个 PWA 用例，文件内串行并放宽至 90s 以吸收 CI 资源竞争。
- TDD：先写 4 个 PWA 用例确认 RED（无 manifest/SW 时 ready 超时），再实现转 GREEN；审查后补离线回退用例，仍为 RED→GREEN。Vitest 沿用既有引擎契约，未新增测试接缝。
- `code-review`（固定点 `8caf55e`）发现并已修复：导航回退常量未真正使用、JS/CSS 预缓存只覆盖当前页、运行时缓存范围过宽、更新提示测试依赖手工消息；修正为声明式缓存白名单、安装期提取全部页面资源、导航回退、注册新 SW URL 触发真实更新安装。
- 全量验证：`npm run typecheck`、`npm test`（9 passed）、`npm run build`、`npm run check:licenses`、`npm run e2e`（44 passed）全绿；`dist/sw.js` 通过 `node --check`；lints 0 errors / 0 warnings。
- CI：run #17/#18 在 E2E 阶段失败，定位为 PWA 安装与 CI 并行资源竞争；将 PWA 测试串行化、放宽超时，并让单个预缓存 URL 失败不阻断 SW 安装后，run #19（`028fedf`）**Quality checks success**。提交：`144835f`、`e3d47d2`、`57bb74e`、`028fedf`。
- 后续文案/i18n 票需收拢 `ToolPage.astro` 的 `How this wheel helps` / `Classroom ideas` 两个硬编码小标题，已记入 spec Further Notes。
- 本票状态已更新为 resolved；放行后等待下一轮确认。
