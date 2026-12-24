# 13: 重设计验收断言与全量回归

**What to build:** 在既有 Playwright 页面级与 Vitest 引擎级接缝上补齐重设计的验收断言，确认明暗两态、响应式、无障碍、零外部请求与内容扩展全部达标，并完成全量本地与 CI 回归。不引入 Lighthouse 或视觉回归截图基线依赖，Lighthouse 仅作发布前人工抽检。

**Blocked by:** 11 首页 tool-first 重设计与 FAQ / 使用说明内容, 12 工具页模板 tool-first 重排与小标题文案收拢

**Status:** resolved

**Spec:** [UI 重设计 Spec](../spec.md)；决策依据 `issues/07-token-implementation-mapping.md`

- [x] Playwright 补断言：明暗两态关键文本与控件对比度 ≥4.5:1、CSS token 生效、明暗切换同步页面与转盘。
- [x] Playwright 补断言：响应式 375/768/1024/1440 无横向溢出与 44px 触控目标、`:focus-visible` 焦点环、稳定可访问名称与结果播报。
- [x] Playwright 补断言：零外部请求、FAQ/使用说明可见且禁用 JavaScript 时静态内容可见、静态 SEO 元数据与每页独立 canonical 不变。
- [x] 扇区色板对比度只由 Vitest 纯函数核算，Playwright 不重复计算；不新增测试接缝或视觉回归依赖。
- [x] 全量本地（typecheck、Vitest、check:licenses、build、Playwright）与 CI 质量闸门全绿；现有全部用例不回退；无新增运行时依赖。

## Comments

- `tests/e2e/support/helpers.ts` 增加 WCAG 对比度核算、可见文本前景/背景采集、转盘画布扇区色值采集、触控目标尺寸采集与从文档起点键盘导航的共享助手；不改动业务代码、不新增测试接缝或依赖。
- 新增 `tests/e2e/redesign-acceptance.spec.ts` 8 个页面级验收用例：全站 10 路由明暗两态可见文本与控件 ≥4.5:1（禁用动效截取稳定态）、CSS token 与转盘画布色板随 Theme 下拉同步、4 档视口 × 10 路由 × 明暗两态无横向溢出且交互控件 ≥44×44px、`:focus-visible` 3px 焦点环（含 Spin/输入框/FAQ summary/工具内链）、稳定可访问名称与确定性结果播报、10 路由明暗两态零外部请求、禁用 JS 时全站 FAQ/使用说明/工具正文静态可见、全站独立 Title/Description/Canonical/OG。
- 扇区色板对比度继续仅由 `tests/unit/wheel-theme.test.ts` 纯函数核算；Playwright 只校验画布扇区实际渲染色是否随主题切换，不重复计算对比度。
- 全量本地与 CI 同序闸门全绿：`typecheck`、Vitest 16 passed、`check:licenses`、`build`、Playwright 97 passed（原有 89 条用例无回退）；`package.json` 无新增依赖。
