# 05: 姓名转盘工具页与可复用模板

**Status:** resolved
**Mode:** AFK
**Blocked by:** 02 首页转盘可旋转
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为教师，我想用姓名转盘从班级名单随机点名，以便公平提问。
- 作为教师，我想开启不重复抽取直到一轮结束，以便避免同一学生被连续抽中。
- 作为教师，我想删除已中奖选项，以便下一轮不再抽到同一人。
- 作为搜索引擎用户，我想姓名转盘有独立页面，以便直接找到它。

## What to build

建立可复用的工具页模板与结构化预设数据模式，并交付第一个独立静态工具页：姓名转盘。

## Delivery scope

- 工具页模板：共享布局、Wheel Engine 接入、页面级 SEO 元数据。
- 结构化预设数据结构，供后续工具页复用。
- 姓名转盘独立静态路由：班级名单预设、不重复抽取、删除中奖选项。
- 独立标题、描述、Open Graph 元数据。

## Acceptance criteria

- [x] 姓名转盘是独立静态页，禁用 JavaScript 时主要内容可见。
- [x] 不重复抽取在一轮内不会重复选中同一选项；一轮结束后行为符合公开契约。
- [x] 删除中奖选项后，后续抽取不再包含该选项。
- [x] 页面有独立且正确的标题、描述与 Open Graph 元数据。
- [x] 项目仍可构建、运行和测试。

## Testing strategy

- Vitest 接缝：不重复抽取与删除选项后的公开契约。
- Playwright 接缝：页面渲染、预设加载、抽取与删除的可见行为、元数据断言。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- 其他预设工具页（06）、PWA（07）、GA4（08）、进阶无障碍（09）、本地保存与分享（03/04）。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。

## Comments

- 新增 `/en/name-wheel/` 独立静态页，接入结构化预设 `src/content/presets/name-wheel.json` 与类型化入口 `src/lib/presets.ts`；`BaseLayout` 统一输出 `og:type` / `og:title` / `og:description`，工具页有独立标题和描述。
- `Wheel.astro` 接受 `initialOptions`、`allowNoRepeat`、`allowRemoveWinner`，首页仍使用默认名单；姓名页开启不重复开关与“Remove winner”按钮，删除后同步文本域与引擎选项。
- `WheelEngine` 新增公开契约 `setNoRepeat` / `removeOption`：不重复按索引集合在候选集内加权抽取，一轮结束自动重置；删除选项会重映射已抽取索引并同步第三方轮盘项。
- TDD：先以缺失 `setNoRepeat` / `removeOption` 的 3 个 Vitest 用例确认 RED，再实现转 GREEN；页面级先以 `/en/name-wheel/` 404 与缺失控件确认 RED，再实现 3 个 Playwright 用例转 GREEN。
- 已验证：`npm run typecheck`、`npm test`（8 passed）、`npm run build`、`npm run check:licenses`、`npm run e2e`（22 passed）全绿；lints 0 errors / 0 warnings；无新增依赖。
- `code-review`（固定点 `9e6719e`）发现并已修复：拖拽路径可通过 `onRest` 绕过不重复契约（不重复开启时关闭轮盘交互，按钮旋转仍走 `pickIndex`）；重复同步轮盘项抽取为 `syncWheelItems()`；重复重置选择状态抽取为 `resetSelection()`；`drawn` 重命名为 `drawnIndices`。
- 审查中判断性说明：姓名页复用共享 `Wheel` 组件，因此继承已有 localStorage、主题、静音与权重输入，不作为本票新增范围；Open Graph 已覆盖标题与描述，未新增 `og:image` / `og:url`（票面未要求）。
- 提交：`fcd057d feat: add name wheel template with no-repeat and winner removal`、`79c23c3 fix: address code-review findings for name wheel`。
- 推送后 run #12（`a9a765f`）在 `npm run e2e` 失败；API 未暴露具体断言。本地以 `CI=1` 全量复现时发现：结果原先在按钮旋转动画开始前发布，快速连续抽取会让测试读到同一结果；同时确认视觉停止位置、结果与播报应统一在 `onRest` 发布。
- 已修复：`WheelEngine.spin()` 在存在容器时缓存 `pendingSpinResult`，由 `onRest` 在动画停止时统一发布结果、音效与 `aria-live` 播报；无容器时保持同步公开契约。新增 Playwright 用例先断言按钮点击后仍显示提示、随后才出现结果；不重复用例改为等待每次结果变化后再读取。
- 拖拽路径仍由 `onRest` 使用 `wheel.getCurrentIndex()` 发布，不重复开启时关闭交互，避免绕过 `pickIndex`；headless 中无法稳定复现第三方拖拽惯性，按代码路径与按钮旋转共用 `onRest` 验证。

