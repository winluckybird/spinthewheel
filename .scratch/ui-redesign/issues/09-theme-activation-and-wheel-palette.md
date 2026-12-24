# 09: 明暗主题激活与转盘扇区配色/对比度契约

**What to build:** 切换转盘主题时，页面级明暗 token 与转盘扇区色板同步生效，且两套色板的标签对比度有纯函数契约保障。现有 Wheel 主题下拉在切换扇区色板的同时，把明暗状态写到文档根元素的 `data-theme` 以激活页面级 token（默认 light、不自动跟随系统偏好、不新增全局切换控件）；转盘扇区换成决策确定的浅色/深色两套色板；抽出对比度纯函数并在引擎级测试断言所有扇区在两套主题下均 ≥4.5:1。

**Blocked by:** 08 设计系统 token 映射与自托管 Inter 落地

**Status:** ready-for-agent

**Spec:** [UI 重设计 Spec](../spec.md)；决策依据 `issues/02-wheel-palette-contrast.md`、`issues/07-token-implementation-mapping.md`

- [ ] 浅色扇区色板 `['#FFEDD5','#DBEAFE','#FEF3C7','#DCFCE7']` + 标签 `#0F172A`，深色扇区色板 `['#7C2D12','#1E3A8A','#14532D','#581C87']` + 标签 `#F8FAFC`；每主题单一标签色。
- [ ] 对比度纯函数（WCAG 相对亮度）纳入 Vitest 引擎接缝，断言两套色板所有扇区标签对比度 ≥4.5:1（浅色最小 14.63:1、深色最小 8.71:1）。
- [ ] 主题下拉切换时同步设置页面根元素 `data-theme` 为 `light` / `dark`，页面级 token 随之切换；初始化按本地配置恢复、默认 `light`，不跟随系统 `prefers-color-scheme`。
- [ ] 不新增全局主题切换控件；本地配置、分享链接与 JSON 导入导出契约、主题持久化行为保持不变。
- [ ] 类型检查、Vitest、许可证核查、构建、Playwright 全绿；无新增依赖；无无障碍回退。
