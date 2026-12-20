# 07: PWA 安装与离线

**Status:** ready-for-agent
**Mode:** AFK
**Blocked by:** 06 其余预设工具页与 SEO 基础
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为教师，我想把站点安装到主屏，以便像 App 一样快速打开。
- 作为网络不稳定的教室中的教师，我想断网时仍能打开已缓存工具页并转盘，以便课堂不中断。
- 作为站点所有者，我想新版本发布后旧缓存被清理并有更新提示，以便用户不会卡在旧版本。

## What to build

可安装 PWA；service worker 缓存工具页与静态资源；缓存版本管理、旧缓存清理与版本更新提示；真实浏览器离线可用。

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
