# 02: 转盘扇区配色与对比度决策

**Type:** grilling
**Status:** resolved
**Blocked by:** 01 设计系统基线（Design System Baseline）

## Question

基于设计系统基线，确定 `WheelEngine` 浅色/深色两套转盘扇区配色与标签色：与橙/蓝主题协调、扇区可区分、标签在两套主题下对比度 ≥4.5:1，并明确主题切换入口如何复用现有 `setTheme`。给出具体的色值数组与对比度验证方式。

## Answer

用户决定转盘使用 **4 种颜色**，采用统一标签色 + 纯函数核算契约 + 复用现有主题入口。

**色板（已按循环相邻区分度最优排列）**
- 浅色 `itemBackgroundColors`：`['#FFEDD5', '#DBEAFE', '#FEF3C7', '#DCFCE7']`（橙/蓝/黄/绿粉彩），`itemLabelColors: ['#0F172A']`
- 深色 `itemBackgroundColors`：`['#7C2D12', '#1E3A8A', '#14532D', '#581C87']`（橙棕/蓝/绿/紫饱和深色），`itemLabelColors: ['#F8FAFC']`

**WCAG 对比度核算（全扇区 ≥4.5:1）**
- 浅色 vs `#0F172A`：15.58 / 14.63 / 16.03 / 16.26，最小 14.63:1
- 深色 vs `#F8FAFC`：8.96 / 9.90 / 8.71 / 10.39，最小 8.71:1
- 相邻扇区区分度（含首尾循环）：浅色最小 RGB 距离 42.1，深色最小 96.8；橙/蓝呼应品牌主色。

**契约与实现指向（留待实现阶段执行，本票不改业务代码）**
- 每主题单一标签色、扇区同明度档，保证任意扇区标签 ≥4.5:1；抽对比度纯函数（WCAG 相对亮度）并在 Vitest 引擎接缝断言两套色板所有扇区均 ≥4.5:1。
- 不改 Theme 下拉、统一配置结构、localStorage 与分享/JSON 契约；仅替换 `WheelEngine` 内两套色板常量与标签色，并把对比度契约纳入引擎测试。
- 扇区色板为本票真源，实现时同步在 `design-system/spin-the-wheel/tokens.json` 与 `MASTER.md` 补记（与「设计系统基线」保持一致）。
