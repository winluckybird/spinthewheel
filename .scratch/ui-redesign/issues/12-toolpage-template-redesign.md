# 12: 工具页模板 tool-first 重排与小标题文案收拢

**What to build:** 单一共享工具页模板驱动全部 9 个预设工具页，统一应用设计系统 token 并把介绍性正文移到转盘之后，使转盘成为首屏焦点；两个硬编码小标题收拢到英文 JSON 文案层并把偏教学的措辞改为中性，以适配所有预设场景。不逐页复制视觉代码，差异仅来自结构化预设与文案数据。

**Blocked by:** 10 共享组件 token 换肤与纯 CSS 交互规范

**Status:** ready-for-agent

**Spec:** [UI 重设计 Spec](../spec.md)；决策依据 `issues/03-faq-content.md`、`issues/05-toolpage-redesign.md`

- [ ] 工具页顺序为 `紧凑页头 → Wheel → intro/useCases card 区块 → ToolLinks`，intro/useCases 从转盘之上移到转盘之后；同意条仍由共享布局置底。
- [ ] 两个 `h2` 小标题读 `tools.section.intro`（"How this wheel helps"）与 `tools.section.useCases`（"Ways to use it"，替换原 "Classroom ideas"），段落读各预设的 `intro` / `useCases`；工具页不放 FAQ、不放 How to use。
- [ ] 所有区块仅引用 token、不写死十六进制；9 个工具页共享同一模板与同一套 token，差异仅来自结构化预设数据。
- [ ] 每页独立 Title / Description / H1 / Canonical / Open Graph 由共享布局从预设生成；静态 HTML 可抓取、禁用 JavaScript 静态正文可见。
- [ ] 明暗沿用转盘现有下拉、44px 触控、`:focus-visible`、稳定可访问名称、结果播报与响应式 375/768/1024/1440 无横向溢出全部保留；无新增依赖，现有 Playwright/Vitest 契约不回退。
