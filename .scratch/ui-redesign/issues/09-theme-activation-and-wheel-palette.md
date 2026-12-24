# 09: 明暗主题激活与转盘扇区配色/对比度契约

**What to build:** 切换转盘主题时，页面级明暗 token 与转盘扇区色板同步生效，且两套色板的标签对比度有纯函数契约保障。现有 Wheel 主题下拉在切换扇区色板的同时，把明暗状态写到文档根元素的 `data-theme` 以激活页面级 token（默认 light、不自动跟随系统偏好、不新增全局切换控件）；转盘扇区换成决策确定的浅色/深色两套色板；抽出对比度纯函数并在引擎级测试断言所有扇区在两套主题下均 ≥4.5:1。

**Blocked by:** 08 设计系统 token 映射与自托管 Inter 落地

**Status:** resolved

**Spec:** [UI 重设计 Spec](../spec.md)；决策依据 `issues/02-wheel-palette-contrast.md`、`issues/07-token-implementation-mapping.md`

- [x] 浅色扇区色板 `['#FFEDD5','#DBEAFE','#FEF3C7','#DCFCE7']` + 标签 `#0F172A`，深色扇区色板 `['#7C2D12','#1E3A8A','#14532D','#581C87']` + 标签 `#F8FAFC`；每主题单一标签色。
- [x] 对比度纯函数（WCAG 相对亮度）纳入 Vitest 引擎接缝，断言两套色板所有扇区标签对比度 ≥4.5:1（浅色最小 14.63:1、深色最小 8.71:1）。
- [x] 主题下拉切换时同步设置页面根元素 `data-theme` 为 `light` / `dark`，页面级 token 随之切换；初始化按本地配置恢复、默认 `light`，不跟随系统 `prefers-color-scheme`。
- [x] 不新增全局主题切换控件；本地配置、分享链接与 JSON 导入导出契约、主题持久化行为保持不变。
- [x] 类型检查、Vitest、许可证核查、构建、Playwright 全绿；无新增依赖；无无障碍回退。

## Comments

- `wheel-engine.ts` 导出 `WHEEL_THEMES`（`backgrounds` / `labelColors`，每主题单一标签色）与 WCAG 相对亮度纯函数 `contrastRatio`；`syncPalette` 复用构造与 `setTheme` 的色板赋值。
- `Wheel.astro` 新增 `applyTheme(theme)` 统一调用 `engine.setTheme` 与 `document.documentElement.dataset.theme = theme`；在初始化（按本地配置或默认 light）、主题下拉切换与 `applyStoredState` 中调用，页面级 token 随之切换；不新增全局切换控件。
- 色板与标签色按 02 决策回写 `design-system/spin-the-wheel/tokens.json` 的 `wheel` 段与 `MASTER.md`，含各扇区对比度核算。
- TDD：先写 4 个 Vitest 契约用例（色板、参考对比度、两主题全扇区 ≥4.5:1、最小对比度）与 3 个 Playwright 行为用例，确认 RED 后实现转 GREEN。
- `code-review`（固定点 `b4c2342`）发现并已修复：1 处 `CODING_STANDARDS.md:7` 硬违规（`applyStoredState` 绕过 `setPressed` 直接写 `aria-pressed`）、色板未回写设计系统真源、测试未拆成一行为一测试、引擎内色板赋值重复与 `labels` 命名歧义（改为 `labelColors`）。
- 判断保留：分享/JSON 导入配置含主题时同步 `data-theme` 属「页面级 token 与扇区色板同步生效」的应有行为，数据格式与持久化契约不变；暗态恢复的 SSR 首屏闪烁由 07 决策「默认 light、不跟随系统、静态快照一致」有意接受，画布表面与全屏白底 token 化留待 10 票，对比度/响应式/焦点环完整断言留待 13 票。
- 全量验证（含 `CI=1`）：typecheck、Vitest 16 passed、check:licenses、build、Playwright 63 passed 全绿；lints 0；无新增依赖。CI run #36（`30dfc47`）**success**。提交：`22147e1 feat`、`30dfc47 fix`。
