# 04: URL 分享与 JSON 导入导出

**Status:** ready-for-agent
**Mode:** AFK
**Blocked by:** 02 首页转盘可旋转
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为用户，我想把转盘配置编码进链接并分享，以便同事直接复用同一份名单。
- 作为收到链接的用户，我想打开即恢复配置，以便无需手动重建。
- 作为用户，我想导入/导出 JSON 配置，以便备份和跨设备迁移。
- 作为用户，我想异常分享配置给出清晰提示，以便不会卡在空白页面。

## What to build

基于 02 的配置模型，提供分享链接编解码、JSON 导入导出，以及对损坏/不兼容分享配置的健壮处理。本票不依赖 03 的本地保存。

## Delivery scope

- 将当前转盘配置编码进 URL；打开链接还原配置。
- JSON 导出当前配置；JSON 导入并应用有效配置。
- 异常/不兼容配置的用户可见错误提示与安全降级。

## Acceptance criteria

- [ ] 在浏览器 A 生成分享链接，浏览器 B 新上下文打开后显示同一配置。
- [ ] 导出的 JSON 可重新导入并得到同一配置。
- [ ] 损坏分享参数时页面显示可理解的错误提示，且仍可继续输入新选项。
- [ ] 分享与导入导出不依赖 localStorage 中已有的数据。
- [ ] 项目仍可构建、运行和测试。

## Testing strategy

- Playwright 接缝：真实浏览器中的链接还原、JSON 导入导出、异常配置处理。
- 不新增存储或编解码测试接缝；Vitest 仍只覆盖 02 的引擎公开契约。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- 本地持久化（03）、云存储、账号、第三方文件服务。

## Note

- JSON 导入导出为本轮拆分中用户明确新增的范围，待下一轮回填 spec。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。
