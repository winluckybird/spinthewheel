# 03: 本地保存名单

**Status:** ready-for-agent
**Mode:** AFK
**Blocked by:** 02 首页转盘可旋转
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为教师，我想把班级名单保存在浏览器本地，以便学生数据不离开设备。
- 作为用户，我想刷新页面后名单与配置仍在，以便不用重复录入。
- 作为注重隐私的用户，我想不需要账号就能使用，以便避免个人信息收集。

## What to build

转盘选项与配置以版本化格式保存到 localStorage，页面加载时自动恢复；损坏的本地数据不会破坏页面可用性。

## Delivery scope

- 版本化序列化格式与本地存储读写。
- 页面初始化时恢复上次配置；变更时保存。
- 异常/旧版本数据的安全降级与可观察提示。

## Acceptance criteria

- [ ] 用户输入选项、调整配置后刷新，内容恢复。
- [ ] 本地存储被写入人为损坏的数据时，页面仍可打开并允许重新输入。
- [ ] 数据只保存在浏览器本地，无网络上传。
- [ ] 项目仍可构建、运行和测试。

## Testing strategy

- Playwright 接缝：在真实浏览器中写入、刷新、恢复、损坏数据降级。
- 不新增独立存储测试接缝；Vitest 仅沿用 02 的引擎契约测试。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- URL 分享与 JSON 导入导出（04）、云同步、账号、数据库。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。
