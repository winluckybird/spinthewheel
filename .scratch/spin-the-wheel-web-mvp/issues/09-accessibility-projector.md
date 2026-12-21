# 09: 无障碍与投屏打磨

**Status:** resolved
**Mode:** AFK
**Blocked by:** 05 姓名转盘工具页与可复用模板
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为使用键盘的用户，我想仅用键盘完成完整转盘流程，以便独立操作。
- 作为屏幕阅读器用户，我想控件与结果有正确语义与播报，以便理解状态变化。
- 作为教师，我想全屏、大字体、投屏友好的界面，以便后排学生看清。
- 作为移动端用户，我想在小屏幕上也能顺畅使用，以便随时随地转盘。

## What to build

在 02 的基础无障碍之上进一步完善键盘操作、屏幕阅读器支持、投屏/全屏、大字体与移动端体验。

## Delivery scope

- 全键盘可达与可操作的完整流程。
- 屏幕阅读器可理解的控件名称、状态与结果播报。
- 全屏模式、大字体显示、投影友好的对比度与控件尺寸。
- 移动端响应式布局与触控可用性。

## Acceptance criteria

- [x] 仅用键盘可完成输入、旋转、重置与主要配置。
- [x] 结果变化可被屏幕阅读器感知，控件有清晰名称与状态。
- [x] 全屏与大字体模式可用，投屏时信息清晰可见。
- [x] 移动端视口下控件不溢出且可操作。
- [x] 项目仍可构建、运行和测试。

## Testing strategy

- Playwright 接缝：键盘流程、语义断言、全屏/大字体、移动端视口。
- Vitest 接缝：不新增；沿用 02 的引擎契约。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- 新增第三方 UI 库、原生 App、新功能、重做视觉设计。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。

## Comments

- 在共享 `Wheel` 组件与 `global.css` 中完成：3px `:focus-visible` 焦点环、44px 触控目标、`touch-action: manipulation`、全屏与 118% 大字体切换；所有工具页自动继承，无新增依赖、无新测试接缝。
- 屏幕阅读器语义：转盘画布 `role="img"` 通过 `aria-describedby` 指向带 `id` 的结果区；结果区 `role="status"` + `aria-live="polite"` + `aria-atomic="true"`；Mute/Fullscreen/Large text 均有稳定名称与 `aria-pressed`。
- `WheelEngine` 新增公开契约 `setLargeText`，在开启大字体时把 `spin-wheel` 的 `itemLabelFontSizeMax` 从 100 提到 130，使转盘画布文字同步放大，而非只放大页面 UI。
- TDD 四个垂直切片：键盘焦点 → 语义播报 → 全屏/大字体 → 移动端，均先 RED 后 GREEN；最终本票 5 个 Playwright 用例，全量 E2E 49 passed、Vitest 9 passed。
- `code-review`（固定点 `e28269a`）发现并已修复：切换按钮同时改文案与 `aria-pressed` 造成语义冲突（改为稳定名称）、全屏 API 不支持时按钮仍显示可用（禁用并 `aria-disabled`）、大字体未作用到画布标签（引擎扩字号）、键盘覆盖缺 No repeat/Remove winner/显示控件（补用例）、重复 pressed 更新与别名命名（提取 `setPressed` 并重命名）。
- 本地验证：typecheck、Vitest（9 passed）、Playwright（49 passed）、build、license（LGPL 仅告警）、lint 0 全绿。
- CI：`aa06463` 的 run #21 在 `npm run e2e` 失败（日志需登录，具体断言不可见）；审查修复提交 `297a2ac` 的 run #22 **Success**（1m15s）。最终以 #22 为准。
- 票已 resolved。
