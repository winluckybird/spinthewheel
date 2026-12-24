# Spec: Spin the Wheel UI 重设计

Status: ready-for-agent

来源：`.scratch/ui-redesign/map.md` 及其 7 张已 resolved 的 wayfinder 决策票（`issues/01`–`07`）；设计智能由 `ui-ux-pro-max` 提供。已锁定决策见地图 `Notes`，7 项决策答案已全部回填至下方「Implementation Decisions」。

## Problem Statement

作为站点所有者，我发现当前网站虽然功能完整、无障碍与 SEO 达标，但视觉上仍是 Tailwind 默认样式（slate 按钮、白底、无设计系统），缺少与「面向教师/课堂的俏皮工具」匹配的个性与一致的视觉层级；我想在不牺牲静态优先、隐私本地优先、无障碍与零外部请求的前提下，用一套统一的设计系统重设计全站 UI，让转盘成为首屏焦点、页面更有辨识度且更清晰易用。

## Solution

用 `ui-ux-pro-max` 产出一份持久化设计系统（风格、配色、字体、间距、圆角、阴影、组件 token）与逐页重设计决策，收敛为本 spec 及后续 tickets，再按 TDD 实施。设计方向已锁定为「克制俏皮」：以 Minimalism 的清晰结构为底，融入圆角/柔和阴影/暖色点缀，橙 #F97316 主色 + 信任蓝 #2563EB CTA + 暖白底 #FFF7ED，自托管 Inter 可变字体，明暗两态均可靠，纯 CSS 过渡、无图标、不新增依赖。全站（首页 + 共享 `ToolPage` 模板驱动的 9 个工具页 + 共享组件）统一应用，并增补 FAQ / 使用说明内容。

## User Stories

1. 作为首次访问者，我想一进入首页就看到醒目、有层次感的转盘与清晰的开始操作入口，以便立刻理解并上手。
2. 作为教师，我想在投屏或课堂大屏上看到对比清晰、标签易读的转盘，以便后排学生也能看清选项。
3. 作为使用浅色/深色偏好的用户，我想在明暗两态下都获得一致、舒适、对比度达标的界面，以便长时间使用不刺眼。
4. 作为移动端用户，我想在小屏幕上控件不溢出、触控目标足够大、无横向滚动，以便用手机顺畅转盘。
5. 作为键盘与屏幕阅读器用户，我想保持清晰的焦点环、稳定可访问名称、状态播报与足够对比度，以便无障碍地完成完整流程。
6. 作为注重隐私的用户，我想页面不发起任何外部字体/图标/脚本请求、名单仍只留在本地，以便学生数据不出设备。
7. 作为搜索引擎用户，我想重设计后页面仍有独立 Title/Description/H1/Canonical、静态首屏内容与内链，以及可直接找到的 FAQ/使用说明，以便快速了解工具并找到相关页面。
8. 作为站点所有者，我想全站视觉由一套 token 与设计系统统一驱动，以便后续新增工具页时保持一致、不逐页复制视觉代码。
9. 作为站点所有者，我想重设计保持 Astro SSG 静态渲染、无新增运行时依赖、通过许可证与质量检查，以便不增加运维与合规成本。
10. 作为开发者，我想用既有 Playwright 页面级与 Vitest 引擎级接缝验证重设计，以便在不引入视觉回归依赖的前提下守住行为与无障碍契约。

## Implementation Decisions

**已锁定（来自 wayfinder 地图 Notes，后续不再重问）：**
- 视觉风格：克制俏皮——Minimalism 清晰结构 + 圆角/柔和阴影/暖色点缀；明暗两态都可靠，不堆 3D 玩具效果。
- 配色：橙 #F97316 主色、信任蓝 #2563EB CTA、暖白底 #FFF7ED（来自 `ui-ux-pro-max` 首推方案）。
- 字体：自托管 Inter 可变字体（`Inter-Variable.woff2`，OFL 许可），零外部请求；落地方式已由「Token 落地映射与验收口径决策」定稿（见下）。
- 范围：全站统一——首页、共享工具页模板、Wheel / WheelShare / 同意条 / 导航与页脚，逐页给决策。
- 转盘画布：扇区配色纳入设计系统，重定浅色/深色两套色板并与主题协调，标签对比度 ≥4.5:1；主题切换入口复用现有。
- 信息架构：增补 FAQ / 使用说明内容（属内容扩展，不引入新功能）。
- 图标与动效：纯 CSS 过渡，无图标、不新增 SVG、不引入 GSAP，遵循 `prefers-reduced-motion`；此决定覆盖 `ui-ux-pro-max` 的默认 SVG 图标建议。
- 交付形态：用 `ui-ux-pro-max --persist` 生成 `design-system/` 下的 `MASTER.md` + `tokens.css`，加逐页重设计决策文档，作为实现输入。
- 测试接缝：沿用 Playwright 页面级（主）+ Vitest 引擎级（辅），不新增视觉回归截图基线依赖。

**已回填（7 张 wayfinder 决策票全部 resolved，逐项对应）：**
- 设计系统基线（已由「设计系统基线」定稿，见 `issues/01-design-system-baseline.md`）：`design-system/spin-the-wheel/` 的 `MASTER.md` / `tokens.json` / `tokens.css`，克制俏皮风格，明暗两态语义色/字号/间距/圆角/阴影刻度齐全，明暗对比度均 ≥4.5:1。
- 转盘浅色/深色扇区色值数组与对比度核算（已由「转盘扇区配色与对比度决策」定稿，见 `issues/02-wheel-palette-contrast.md`）：浅色 `['#FFEDD5','#DBEAFE','#FEF3C7','#DCFCE7']` + 标签 `#0F172A`（最小 14.63:1），深色 `['#7C2D12','#1E3A8A','#14532D','#581C87']` + 标签 `#F8FAFC`（最小 8.71:1）；统一标签色 + 纯函数核算纳入 Vitest，复用现有主题入口。
- FAQ 与使用说明（已由「FAQ 与使用说明内容决策」定稿，见 `issues/03-faq-content.md`）：全站共享一份 FAQ + 3 步 How to use，仅落首页、按 `转盘 → 分享 → How to use → FAQ → ToolLinks` 排列；FAQ 用原生 `<details>` 默认折叠但静态 HTML 全文可见；6 题（privacy / offline / share / weight / no-repeat / accessibility）均基于既有功能，答案 1–2 句平实语气；工具页不重复 FAQ，仅将两个硬编码标题收进 `en.json`（`Classroom ideas` → `Ways to use it`）；文案键 `home.usage.title`、`home.usage.step1/2/3`、`home.faq.title`、`home.faq.<slug>.q/.a`、`tools.section.intro`、`tools.section.useCases`，沿用扁平点分风格。
- 首页逐区块布局与 token 引用（已由「首页逐页重设计决策」定稿，见 `issues/04-home-redesign.md`）：tool-first，紧凑页头（`h1` + 一行描述，保留静态首屏 SEO）→ `Wheel`（首屏主角）→ `WheelShare` → `How to use` → `FAQ` → `ToolLinks`，`ConsentBanner` 仍由 `BaseLayout` 置 `<slot />` 之后；各区块仅引用 `tokens.css` CSS 变量换肤（card 表面 `--color-card`/`--color-card-foreground`/`--color-border`/`--radius-lg`/`--shadow-sm`，CTA `--color-accent`/`--color-on-accent`，焦点环 `--color-ring`），不改 `Wheel.astro` 内部 DOM/脚本、不新增依赖或全局主题切换控件；明暗沿用 Wheel 现有 Light/Dark 下拉，44px 触控、`:focus-visible`、响应式 375/768/1024/1440 与无障碍基线全保留。
- 工具页模板逐区块布局与跨页一致性约束（已由「工具页模板逐页重设计决策」定稿，见 `issues/05-toolpage-redesign.md`）：单一 `ToolPage` + `toolPresets` 数据驱动 9 个工具页，仅引用 `tokens.css` 变量换肤、不逐页复制视觉代码、不改 `Wheel.astro` 内部 DOM/脚本；顺序 `紧凑页头 → Wheel → intro/useCases card → ToolLinks`（intro/useCases 移到转盘之后以对齐 tool-first），两个 `h2` 读 `tools.section.intro` / `tools.section.useCases`（"Ways to use it"），段落读 `preset.intro` / `preset.useCases`；不放 FAQ / How to use；每页独立 Title/Description/H1/Canonical/OG 由 BaseLayout 从 preset 生成；明暗沿用 Wheel 现有下拉，44px 触控、`:focus-visible`、静态 SEO、禁用 JS 可见与响应式 375/768/1024/1440 全保留。
- 共享组件 token 映射、CSS 过渡时长/缓动与状态保持方式（已由「共享组件视觉与交互规范决策」定稿，见 `issues/06-shared-components.md`）：`Wheel`/`WheelShare`/`ConsentBanner`/`ToolLinks` 仅 token 换肤 + 150–300ms ease-out 纯 CSS 过渡、`prefers-reduced-motion` 禁用非必要过渡；主操作 `--color-accent`/`--color-on-accent`、次要 `--color-card`/`--color-card-foreground`+`--color-border`，`aria-pressed="true"` 态用 `--color-primary`/`--color-on-primary`；输入/画布 `--color-card`+`--color-border`、`--radius-md/lg`、焦点环 `--color-ring` 3px；全屏硬编码白底改 `--color-background`；`WheelShare` 提示色用 `--color-primary` 系；不改内部 DOM/脚本、不新增图标/SVG/GSAP，保留全部 `aria-*`、44px 触控、Large text 118%、全屏与明暗 ≥4.5:1 契约。
- token 落地映射与验收口径（已由「Token 落地映射与验收口径决策」定稿，见 `issues/07-token-implementation-mapping.md`）：`global.css` 引 `tokens.css` + Tailwind 4 `@theme inline` 语义映射，不复制第二份色值；自托管 Inter 落 `public/fonts/Inter-Variable.woff2` + `global.css` 的 `@font-face`（`font-weight: 100 900`、`font-display: swap`，不拆子集）+ OFL 声明，纳入 SW 预缓存与白名单；`check:licenses.mjs` 保持只扫 `package-lock.json`；Wheel Theme 下拉同步 `document.documentElement.dataset.theme`（默认 light、不自动跟随系统、不新增全局切换控件）；CI 硬闸门沿用 typecheck / Vitest / check:licenses / build / Playwright，并在 Playwright 补明暗对比度、CSS token 生效、响应式 375/768/1024/1440 与 44px 触控、`:focus-visible`、零外部请求、FAQ/使用说明可见与静态 SEO/禁用 JS 可见断言；Lighthouse 仅作发布前人工抽检、不进 CI，不引入视觉回归截图基线依赖。

## Testing Decisions

- 好测试的标准：只验证外部可见行为与公开契约，不测实现细节、不测第三方 `spin-wheel` 内部；预期值来自独立事实（设计 token、WCAG 对比度阈值、规格），不照抄实现。
- 主接缝 = Playwright 页面级：验证明暗两态渲染与切换、文本与控件对比度达标、响应式视口（375/768/1024/1440）无横向溢出与触控目标 ≥44px、键盘焦点环与 `:focus-visible`、屏幕阅读器语义与结果播报、零外部请求、SEO 元数据与禁用 JavaScript 时静态内容可见、FAQ/使用说明可见。
- 辅助接缝 = Vitest 引擎级：仅当转盘扇区色板或对比度计算抽成纯函数时，复用现有引擎契约测试验证色板与对比度计算；不新增测试接缝。
- 不引入视觉回归截图基线工具（需新增依赖，与「无新增运行时依赖」约束冲突）；现有全量测试、构建、许可证检查与 CI 质量闸门继续作为回归保障。

## Out of Scope

- 实际代码改动与上线由后续 `/to-tickets` → `/implement` 执行，本 spec 与 wayfinder 地图仅产出决策与设计方案；但实现阶段须遵守本 spec 的验收口径。
- Google Fonts 或其他外部字体/图标脚本请求；新增运行时依赖、GSAP、图标库、第三方 UI 库。
- 新增功能页面、账号、支付、GA4 重新启用、SEO 运营、iOS App、Embed API、REST API。
- 重做转盘引擎交互逻辑与本地保存/分享/JSON 等业务行为（本轮只改视觉与增补 FAQ/使用说明内容）。

## Further Notes

- 与 ADR-0001 完全一致：Astro SSG 静态渲染、无后端、本地优先、隐私合规。
- 与 Ticket 09 无障碍基线完全一致：44px 触控、`:focus-visible`、稳定可访问名称与 `aria-pressed`、明暗主题、Lighthouse 无阻断项；重设计不得回退这些能力。
- 当前生产站点未启用 GA4（`PUBLIC_GA_MEASUREMENT_ID` 未配置，零外部请求），重设计须保持零外部请求。
- 字体文件来自 `D:/Fonts/Inter/`，OFL 许可，纳入仓库自托管后须通过 `check:licenses` 与构建产物检查。
- 7 张 wayfinder 决策票已全部 resolved 并回填至「Implementation Decisions」，本 spec 状态 `ready-for-agent`，可直接进入 `/to-tickets` 拆分垂直切片。
