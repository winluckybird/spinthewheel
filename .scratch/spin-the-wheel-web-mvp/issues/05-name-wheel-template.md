# 05: 姓名转盘工具页与可复用模板

**Status:** ready-for-agent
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

- [ ] 姓名转盘是独立静态页，禁用 JavaScript 时主要内容可见。
- [ ] 不重复抽取在一轮内不会重复选中同一选项；一轮结束后行为符合公开契约。
- [ ] 删除中奖选项后，后续抽取不再包含该选项。
- [ ] 页面有独立且正确的标题、描述与 Open Graph 元数据。
- [ ] 项目仍可构建、运行和测试。

## Testing strategy

- Vitest 接缝：不重复抽取与删除选项后的公开契约。
- Playwright 接缝：页面渲染、预设加载、抽取与删除的可见行为、元数据断言。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- 其他预设工具页（06）、PWA（07）、GA4（08）、进阶无障碍（09）、本地保存与分享（03/04）。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。
