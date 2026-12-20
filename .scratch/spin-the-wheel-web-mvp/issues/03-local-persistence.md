# 03: 本地保存名单

**Status:** resolved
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

- [x] 用户输入选项、调整配置后刷新，内容恢复。
- [x] 本地存储被写入人为损坏的数据时，页面仍可打开并允许重新输入。
- [x] 数据只保存在浏览器本地，无网络上传。
- [x] 项目仍可构建、运行和测试。

## Testing strategy

- Playwright 接缝：在真实浏览器中写入、刷新、恢复、损坏数据降级。
- 不新增独立存储测试接缝；Vitest 仅沿用 02 的引擎契约测试。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- URL 分享与 JSON 导入导出（04）、云同步、账号、数据库。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。

## Comments

- 实现 `src/lib/wheel-storage.ts`：统一版本化配置 `{version, options, theme, muted}`；`spin-the-wheel:<namespace>` 键；选项文本与配置互转；损坏/旧版本/非法权重/存储不可用均安全降级并返回可观察提示；无网络上传。
- `Wheel` 组件要求显式 `storageNamespace` prop，首页传入 `home`；刷新后恢复选项、权重、顺序、主题与静音设置；应用/清空/主题/静音变更时保存。
- TDD：先 RED（刷新未恢复、损坏数据无提示、存储不可用无提示），再 GREEN（3 → 5 个 Playwright 用例）；保持两个测试接缝，未新增依赖。
- `code-review`（固定点 `66fe26a`）发现并已修复：显式命名空间、旧版本提示、非法权重校验、存储不可用文案、重复状态同步与版本常量。
- 已验证：typecheck、Vitest（5 passed）、Playwright（10 passed）、build、license、lint 全绿。
- CI：`2a81f5f` 的 run #6 在 `npm run e2e` 失败（本地当时全绿，日志需登录查看）；修复提交 `ca699fe` 的 run #7 **Success**（47s）。最终以 #7 为准。
- 票已 resolved。
