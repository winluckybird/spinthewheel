# 01: Project Foundation

**Status:** resolved
**Mode:** HITL
**Blocked by:** None (can start immediately)
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为开发者，我想用统一命令启动、构建、类型检查、单测与 E2E，以便每个后续切片都能验证。
- 作为站点所有者，我想 CI 自动跑质量检查与第三方许可证核查，以便早期阻止不合规依赖。
- 作为未来非英语用户，我想站点从一开始就具备按语言切换的路由与文案结构，以便后续加语言不用重写。

## What to build

空仓库具备可运行的静态站骨架、两个测试接缝、英文 i18n 路由/文案结构、Cloudflare Pages 构建配置，以及推送后自动运行的质量检查与许可证核查。

## Delivery scope

- Astro 静态站骨架、TypeScript strict、Tailwind CSS。
- Vitest 引擎 API 接缝与 Playwright 页面级接缝的初始化与样例绿测。
- 一个占位工具页，用于验证页面渲染与 E2E 框架。
- 英文 i18n 路由前缀与 JSON 文案结构；首发仅英文。
- Cloudflare Pages 构建配置。
- GitHub Actions 在推送时运行类型检查、Vitest、Playwright 与第三方许可证核查；使用现有包管理器能力或仓库内脚本，不新增第三方依赖。

## Acceptance criteria

- [ ] 开发服务器可启动，占位页可访问。
- [ ] 构建产出静态 HTML，禁用 JavaScript 时占位页主要内容仍可见。
- [ ] 类型检查、Vitest 样例、Playwright 样例均通过。
- [ ] 英文路由与文案结构生效；无翻译页上线。
- [ ] CI 配置存在，推送后能执行质量检查与许可证核查。
- [ ] 项目可构建、可运行、可测试；无数据库、账号、支付或后端服务。

## Testing strategy

- Playwright 接缝：占位页渲染冒烟。
- Vitest 接缝：样例测试证明引擎 API 测试框架可用。
- 按 RED → GREEN → REFACTOR 推进；CI 是两个接缝的唯一自动化入口。

## Non-goals

- 转盘交互、名单保存、分享、PWA、分析、真实工具页、生产部署。
- 不新增技术栈或第三方运行时依赖。

## Human checkpoint

- 需要提供 GitHub 仓库 remote 并授权推送与启用 Actions。仓库当前无 git remote。

## Definition of done

- 上述验收标准全部通过；项目仍可正常构建、运行和测试；无新增 MVP 功能；票状态改为 resolved。

## Comments

- 本地实现已完成：`package.json` 锁定 Astro 7.5.2、TypeScript 7.1.2、Tailwind 4.3.5、Vitest 5.1.2、Playwright 1.66.1；英文 `/en/` 静态占位页、i18n JSON 文案、Vitest/Playwright 接缝、Cloudflare Pages 配置、GitHub Actions 工作流与许可证核查脚本均已落地。
- TDD：先以缺失 `src/lib/copy` 的失败测试确认 RED，再实现文案加载器转 GREEN；页面级 RED 以 `/en/` 缺失导致 webServer 超时确认，页面实现后 GREEN。
- 已验证：`npm run typecheck`、`npm test`、`npm run build`、`npm run e2e`、`npm run check:licenses` 全绿；Playwright 含禁用 JavaScript 的静态内容可见性测试。
- 许可证策略：强 copyleft（GPL/AGPL/SSPL/Commons Clause）与缺失 license 阻断；LGPL 仅告警。当前 `@img/sharp-*` 传递依赖为 LGPL-3.0-or-later，已输出待复核清单。
- 未完成：HITL 人工检查点——仓库无 git remote，未 `git init`/commit/推送，未验证 GitHub Actions 实际运行。`Status` 保持 `claimed`，待人工提供 remote 并授权后再改为 `resolved`。
- `code-review` 未执行：该 skill 需要固定点与 git diff，当前无 git 仓库。
- 已 `git init -b main`、添加 `origin https://github.com/winluckybird/spinthewheel`，提交 `4206d04 chore: implement project foundation` 并推送到 `main`。仓库 Actions 已自动触发 `Quality checks #1`（commit `4206d04`）并最终为 **Success**；随后 `f33b5bc` 的 `Quality checks #2` 也为 **Success**。两个 run 均仅有 Node.js 20 actions 版本警告，不构成失败。票已 resolved。
