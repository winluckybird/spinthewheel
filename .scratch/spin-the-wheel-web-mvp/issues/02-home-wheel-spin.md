# 02: 首页转盘可旋转

**Status:** resolved
**Mode:** AFK
**Blocked by:** 01 Project Foundation
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为首次访问者，我想打开首页就看到转盘，以便立刻使用。
- 作为用户，我想输入、批量粘贴、编辑、清空选项，以便准备转盘内容。
- 作为用户，我想点击或拖拽旋转并看到结果，以便得到随机选择。
- 作为用户，我想设置权重、静音和基础主题，以便适配不同场景。
- 作为使用辅助技术的用户，我想结果有文本描述，以便理解发生了什么。

## What to build

首页具备完整可演示的转盘体验：共享转盘组件、Wheel Engine 薄封装（公开 API 与可注入随机来源）、Web Audio 短音与静音控制、基础主题、权重配置与基础无障碍能力。

## Delivery scope

- 共享转盘组件与 Wheel Engine 薄封装；不直接向页面暴露第三方库 API。
- 公开契约：设置选项/权重、执行一次旋转、返回结果、结果回调、注入随机来源、销毁。
- 首页输入、批量粘贴、编辑、清空选项；按钮与拖拽触发旋转；结果展示与重置。
- Web Audio 生成的短音与静音开关；基础主题切换。
- 基础无障碍：可聚焦控件、结果文本描述、基本语义标签。

## Acceptance criteria

- [x] 用户输入选项后点击旋转，页面显示一个来自选项集合的结果。
- [x] 批量粘贴一行一个选项可正确拆分为多个选项。
- [x] 注入固定随机来源时，结果可重复；权重配置在公开契约测试中体现。
- [x] 静音开关生效，不产生意外声音；基础主题可切换且不影响可用性。
- [x] 键盘可到达主要控件，结果有可访问文本。
- [x] 项目仍可构建、运行和测试。

## Testing strategy

- Vitest 接缝：随机来源注入、权重、回调顺序、公开状态契约；不测第三方库内部。
- Playwright 接缝：首页输入、旋转、结果、静音、主题、基础可聚焦性。
- TDD RED → GREEN → REFACTOR；两个接缝不重复覆盖同一逻辑。

## Non-goals

- 本地持久化（03）、URL 分享与 JSON 导入导出（04）、其他工具页（05/06）、PWA（07）、GA4（08）、进阶无障碍打磨（09）。

## Definition of done

- 验收标准全部通过；类型检查、Vitest、Playwright 均绿；无新增依赖；票状态改为 resolved。

## Comments

- 新增批准依赖 `spin-wheel@5.0.2`（MIT）作为第三方转盘实现；项目内 `WheelEngine` 公开 API 封装随机来源注入、权重、结果订阅与销毁，页面不依赖第三方库 API。
- TDD：Vitest 先 RED（缺失 `src/lib/wheel-engine`）后 GREEN（4 个引擎契约测试）；Playwright 先 RED（缺失选项输入控件）后 GREEN（2 个首页行为测试）。
- 实现包含共享 `Wheel` 组件：批量粘贴/应用/清空、旋转与结果展示、Web Audio 短音与静音开关、明暗主题、可访问标签与 `aria-live` 结果。
- 已验证：`npm run typecheck`、`npm test`（5 passed）、`npm run e2e`（4 passed）、`npm run build`、`npm run check:licenses` 全绿；lints 0 errors / 0 warnings。
- 票已 resolved。
- `code-review`（固定点 `76df0a3`）发现并已修复：生产随机源改为 `crypto.getRandomValues`（不可用时回退 `Math.random`）；第三方 `spin-wheel` 的实例化与属性操作全部收进 `WheelEngine`，页面不再直接依赖其 API；拖拽结束通过 `onRest` 发布结果；新增 `label|weight` 权重输入入口；Playwright 补主题切换与键盘旋转；移除未使用的 `WheelOption.value`。
- 审查中的判断性提醒：`subscribe`/`destroy` 虽被 Standards 代理视为 speculative，但票面明确要求“订阅结果回调、销毁实例”，保留。`PROMPT` 在静态 HTML 与脚本中各出现一次，前者服务于禁用 JavaScript 的可见性验收，保留。
- 修复后复验：typecheck、Vitest（5 passed）、Playwright（5 passed）、build、lint 全绿。
