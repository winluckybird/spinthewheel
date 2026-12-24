# 13: 重设计验收断言与全量回归

**What to build:** 在既有 Playwright 页面级与 Vitest 引擎级接缝上补齐重设计的验收断言，确认明暗两态、响应式、无障碍、零外部请求与内容扩展全部达标，并完成全量本地与 CI 回归。不引入 Lighthouse 或视觉回归截图基线依赖，Lighthouse 仅作发布前人工抽检。

**Blocked by:** 11 首页 tool-first 重设计与 FAQ / 使用说明内容, 12 工具页模板 tool-first 重排与小标题文案收拢

**Status:** ready-for-agent

**Spec:** [UI 重设计 Spec](../spec.md)；决策依据 `issues/07-token-implementation-mapping.md`

- [ ] Playwright 补断言：明暗两态关键文本与控件对比度 ≥4.5:1、CSS token 生效、明暗切换同步页面与转盘。
- [ ] Playwright 补断言：响应式 375/768/1024/1440 无横向溢出与 44px 触控目标、`:focus-visible` 焦点环、稳定可访问名称与结果播报。
- [ ] Playwright 补断言：零外部请求、FAQ/使用说明可见且禁用 JavaScript 时静态内容可见、静态 SEO 元数据与每页独立 canonical 不变。
- [ ] 扇区色板对比度只由 Vitest 纯函数核算，Playwright 不重复计算；不新增测试接缝或视觉回归依赖。
- [ ] 全量本地（typecheck、Vitest、check:licenses、build、Playwright）与 CI 质量闸门全绿；现有全部用例不回退；无新增运行时依赖。
