# 04: URL 分享与 JSON 导入导出

**Status:** resolved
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

- [x] 在浏览器 A 生成分享链接，浏览器 B 新上下文打开后显示同一配置。
- [x] 导出的 JSON 可重新导入并得到同一配置。
- [x] 损坏分享参数时页面显示可理解的错误提示，且仍可继续输入新选项。
- [x] 分享与导入导出不依赖 localStorage 中已有的数据。
- [x] 项目仍可构建、运行和测试。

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

## Comments

- 实现 `src/lib/wheel-share.ts`：URL hash（`#wheel=<base64url>`）编解码、JSON 导入导出、UTF-8/Emoji 安全、上限校验（hash 8000 字符、JSON 1MB）与剪贴板回退。复用 03 的 `parseWheelConfig` 与 `ConfigParseResult`，未重复实现配置校验。
- `WheelShare.astro` 独立于工具页，通过带 `namespace` 的自定义事件与 `Wheel` 通信；分享链接必须经用户确认才应用，不会未经确认覆盖本地名单。无网络请求、无第三方依赖。
- TDD：先 RED（8 个分享/JSON 用例）再 GREEN；最终 Playwright 19 passed（含标签中 `|`、首尾空格与 XSS payload 用例），保持两个测试接缝。
- `code-review`（固定点 `d0b5ce9`）发现并已修复：标签文本往返丢失特殊字符（`\` 与 `|` 转义）、事件未隔离多工具页实例、配置快照重复、JSON 解析重复、响应模式由隐式变量改为事件 detail。
- 本地验证：typecheck、Vitest（5 passed）、Playwright（19 passed）、build、license、lint 全绿。E2E 曾因本地 safe-delete 清理钩子超时中断，改用全新输出目录 `--output=test-results/verify-04` 后全绿；CI 无此问题。
- CI：`0c407cb` run #9 **Success**（56s）；`344563a` run #10 **Success**（45s）。
- LGPL 告警核查：路径为根 devDependency `astro@7.5.2`(MIT) → optional `sharp@0.35.6`(Apache-2.0) → 各平台 `@img/sharp-*@0.35.6`(optional) → `@img/sharp-libvips-*@1.3.5`(LGPL-3.0-or-later)。`@img/sharp-wasm32@0.35.6` 为 `Apache-2.0 AND LGPL-3.0-or-later AND MIT`，`@img/sharp-win32-*` 为 `Apache-2.0 AND LGPL-3.0-or-later`。这些是 Astro 构建期可选原生图像优化依赖，`dist/` 中无 `.node` 或 libvips 文件，不随静态站点分发给终端用户。LGPL-3.0-or-later 允许商业使用与链接；未修改库、保留许可声明、允许替换/重链接即可，部署静态产物无需公开应用源码。不因告警替换依赖。
- 票已 resolved。
