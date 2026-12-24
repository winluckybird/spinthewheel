# 12: 工具页模板 tool-first 重排与小标题文案收拢

**What to build:** 单一共享工具页模板驱动全部 9 个预设工具页，统一应用设计系统 token 并把介绍性正文移到转盘之后，使转盘成为首屏焦点；两个硬编码小标题收拢到英文 JSON 文案层并把偏教学的措辞改为中性，以适配所有预设场景。不逐页复制视觉代码，差异仅来自结构化预设与文案数据。

**Blocked by:** 10 共享组件 token 换肤与纯 CSS 交互规范

**Status:** resolved

**Spec:** [UI 重设计 Spec](../spec.md)；决策依据 `issues/03-faq-content.md`、`issues/05-toolpage-redesign.md`

- [x] 工具页顺序为 `紧凑页头 → Wheel → intro/useCases card 区块 → ToolLinks`，intro/useCases 从转盘之上移到转盘之后；同意条仍由共享布局置底。
- [x] 两个 `h2` 小标题读 `tools.section.intro`（"How this wheel helps"）与 `tools.section.useCases`（"Ways to use it"，替换原 "Classroom ideas"），段落读各预设的 `intro` / `useCases`；工具页不放 FAQ、不放 How to use。
- [x] 所有区块仅引用 token、不写死十六进制；9 个工具页共享同一模板与同一套 token，差异仅来自结构化预设数据。
- [x] 每页独立 Title / Description / H1 / Canonical / Open Graph 由共享布局从预设生成；静态 HTML 可抓取、禁用 JavaScript 静态正文可见。
- [x] 明暗沿用转盘现有下拉、44px 触控、`:focus-visible`、稳定可访问名称、结果播报与响应式 375/768/1024/1440 无横向溢出全部保留；无新增依赖，现有 Playwright/Vitest 契约不回退。

## Comments

- `src/content/copy/en.json` 新增 `tools.section.intro`（"How this wheel helps"）与 `tools.section.useCases`（"Ways to use it"）；`ToolPage.astro` 改为通过 `getCopy` 读取这两个键，移除硬编码 "Classroom ideas"。
- `src/components/ToolPage.astro` 重排为 `紧凑页头（header h1 + 一行描述）→ Wheel（card-surface 包裹）→ intro/useCases card 区块 → ToolLinks`，intro/useCases 从转盘之上移到之后；9 个工具页共用同一模板，仅由 `toolPresets` 与文案数据驱动，未放 FAQ/How to use，未新增脚本/依赖。
- 各区块引用设计系统 token（`card-surface`、`mt-xl`、`p-lg`、`mt-sm`、`mt-lg`、`text-muted-foreground`、`font-heading`）；标题与段落颜色在明暗两态下取 `card-foreground` / `muted-foreground`。
- TDD：新增 `tests/e2e/toolpage-redesign.spec.ts` 5 个页面级用例（9 页 tool-first 顺序与无 FAQ/How to use、共享文案与预设正文、明暗 token 卡片、禁用 JS 静态正文可见、375/768/1024/1440 无横向溢出），先确认 4 failed / 1 passed 的 RED，再实现转 GREEN。
- 现有 `preset-tool-pages.spec.ts` 继续覆盖每页独立 Title/Description/H1/Canonical/OG 与静态正文；全量验证（含 `CI=1`）：typecheck、Vitest 16 passed、check:licenses、build、Playwright 89 passed 全绿；无新增依赖。
- code-review（固定点 `064e7de`）：发现并修复两处 Standards 轴问题——三个新 spec 重复定义样式读取、主题切换、文案读取、Tab 焦点辅助与 token 期望值（违反 `CODING_STANDARDS.md` 的共享辅助/跨文件复制规则），已抽取到 `tests/e2e/support/helpers.ts` 并复用既有 accessibility 的 Tab 辅助；首页 canonical 断言硬编码生产域名（违反「不硬编码 host」规则），改为 host-agnostic 正则。Spec 轴无缺失；修复后全量验证 typecheck、Vitest 16、check:licenses、build、Playwright 89 全绿。
