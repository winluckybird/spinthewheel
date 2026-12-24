# UI 重设计 wayfinder 地图

## Destination

一份用 `ui-ux-pro-max` 产出的 UI 重设计**决策与设计方案**：设计系统（风格、配色、字体、间距、组件 token）+ 逐页重设计决策，收敛成可执行的 spec/tickets，**不改业务代码**。实际实现交给后续 `/to-spec` → `/to-tickets` → `/implement`。

## Notes

- Domain: 面向教师/课堂的静态 Web 转盘工具站（10 个独立静态工具页 + 首页，共享 Wheel/WheelShare/同意条/导航）。
- Skills every session should consult: `ui-ux-pro-max`（设计系统与 UX 规则）、`grilling` + `domain-modeling`（决策票）、`wayfinder`（流程）。
- 约束（ADR-0001 与质量基线，硬约束）：Astro SSG 静态渲染；不新增运行时依赖；零外部请求（无 Google Fonts / 外部图标脚本）；视觉靠 CSS 变量 + Tailwind token + 内联样式实现；保留 Ticket 09 的 44px 触控、`:focus-visible`、明暗主题、无障碍与 Lighthouse 无阻断项；无数据库/账号/支付；GA4 生产未启用。
- **已锁定决策（standing，后续票不再重问）**：
  - 风格：**克制俏皮**——Minimalism 的清晰结构为底，融入圆角/柔和阴影/暖色点缀；明暗两态都可靠，不堆 3D 玩具效果。
  - 配色：**橙 #F97316 主色 + 信任蓝 #2563EB CTA**，暖白底 #FFF7ED（`ui-ux-pro-max` 首推）。
  - 字体：**自托管 Inter**——`D:/Fonts/Inter/Inter-Variable.woff2`（349KB，可变字重，OFL 许可），零外部请求、可通过许可证核查。
  - 范围：**全站统一**——首页 + 工具页模板 + 所有共享组件（Wheel / WheelShare / 同意条 / 导航 / 页脚），逐页给决策。
  - 转盘画布：**纳入设计系统**——重定浅色/深色扇区色板，与橙/蓝主题协调，标签对比度 ≥4.5:1；主题切换入口复用现有。
  - 信息架构：**增补 FAQ / 使用说明**（属内容扩展，需新增文案，不引入未经确认的功能）。
  - 图标/动效：**纯 CSS 过渡，无图标、不新增 SVG、不引 GSAP**，遵循 `prefers-reduced-motion`。此决定覆盖 `ui-ux-pro-max` 的「SVG 图标」默认建议。
  - 交付形态：用 `ui-ux-pro-max --persist` 生成 `design-system/` 下的 `MASTER.md` + `tokens.css`，加一份逐页重设计决策文档，作为 `/to-spec` 输入。

## Decisions so far

- [设计系统基线（Design System Baseline）](issues/01-design-system-baseline.md): 产出 `design-system/spin-the-wheel/` 的 `MASTER.md` + `tokens.json` + `tokens.css`，对齐 8 项锁定决策（克制俏皮、橙+蓝、自托管 Inter、明暗两态、纯 CSS 无图标、tool-first），明暗对比度均 ≥4.5:1。
- [转盘扇区配色与对比度决策](issues/02-wheel-palette-contrast.md): 4 色扇区——浅色粉彩 `#FFEDD5/#DBEAFE/#FEF3C7/#DCFCE7` + 标签 `#0F172A`（最小 14.63:1），深色饱和 `#7C2D12/#1E3A8A/#14532D/#581C87` + 标签 `#F8FAFC`（最小 8.71:1）；统一标签色 + 纯函数核算纳入 Vitest，复用现有主题入口。
- [FAQ 与使用说明内容决策](issues/03-faq-content.md): 全站共享一份 FAQ + 3 步 How to use，仅落首页（`<details>` 折叠、静态 HTML 全文可见）；工具页不重复 FAQ，仅收拢两个硬编码标题（`Classroom ideas` → `Ways to use it`）；6 题 FAQ 与 `home.usage.*` / `home.faq.*` / `tools.section.*` 扁平文案键见票面 Answer。
- [首页逐页重设计决策](issues/04-home-redesign.md): tool-first，紧凑页头 + 转盘首屏主角；顺序 `页头 → Wheel → WheelShare → How to use → FAQ → ToolLinks`，ConsentBanner 仍由 BaseLayout 置底；各区块仅用 `tokens.css` 变量换肤、不改组件内部 DOM/脚本，明暗沿用 Wheel 现有下拉；44px 触控、`:focus-visible`、静态 SEO 与响应式基线全保留。
- [工具页模板逐页重设计决策](issues/05-toolpage-redesign.md): 单一 `ToolPage` + `toolPresets` 数据驱动 9 个工具页，仅 token 换肤、不逐页复制视觉代码；顺序 `紧凑页头 → Wheel → intro/useCases card → ToolLinks`（intro/useCases 从转盘之上移到之后，对齐 tool-first）；两个小标题读 `tools.section.intro` / `tools.section.useCases`（`Ways to use it`）；不放 FAQ/How to use；元数据由 BaseLayout 从 preset 生成，明暗/响应式/无障碍口径同 04。
- [共享组件视觉与交互规范决策](issues/06-shared-components.md): `Wheel`/`WheelShare`/`ConsentBanner`/`ToolLinks` 仅 token 换肤 + 150–300ms ease-out 纯 CSS 过渡、reduced-motion 禁用非必要过渡；主操作 `--color-accent`、次要 `--color-card`+`--color-border`、`aria-pressed` 态用 `--color-primary`；全屏白底改 `--color-background`；不改内部 DOM/脚本，保留全部 `aria-*`、44px 触控、`:focus-visible`(`--color-ring`) 与明暗 ≥4.5:1。
- [Token 落地映射与验收口径决策](issues/07-token-implementation-mapping.md): `global.css` 引 `tokens.css` + Tailwind 4 `@theme inline` 语义映射；自托管 Inter 落 `public/fonts/` + `@font-face` + OFL 声明；Wheel Theme 下拉同步 `document.documentElement.dataset.theme`（默认 light、不跟随系统）；字体纳入 SW 预缓存；CI 沿用 typecheck/Vitest/license/build/Playwright 硬闸门并补对比度、token、响应式、零外部请求断言，Lighthouse 人工抽检；零新增依赖。

**前沿已空**：7 张决策票全部 resolved，可进入 `/to-spec` 回填与 `/to-tickets` 拆分。

## Not yet specified

- 无。7 张决策票已全部 resolved，答案均已回填至 `spec.md` 的 Implementation Decisions。

## Out of scope

- 实际代码改动与上线（目的地止于决策与设计方案；交后续 `/to-spec` → `/to-tickets` → `/implement`）。
- Google Fonts 或其他外部字体/图标脚本请求（与「零外部请求」约束冲突）。
- 新增运行时依赖、GSAP、图标库、第三方 UI 库。
- 新增功能页面、账号、支付、GA4 重新启用、SEO 运营、iOS App。
