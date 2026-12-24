# 07: Token 落地映射与验收口径决策

**Type:** grilling
**Status:** resolved
**Blocked by:** 01 设计系统基线（Design System Baseline）, 04 首页逐页重设计决策, 05 工具页模板逐页重设计决策, 06 共享组件视觉与交互规范决策

## Question

确定设计系统如何落地到现有 Astro + Tailwind 工程而不破坏技术栈：CSS 自定义属性 / Tailwind token 的映射方式、自托管 Inter `@font-face` 的放置与字体子集、明暗主题切换机制、PWA 缓存与许可证核查的影响，以及重设计验收口径（Lighthouse 阈值、对比度、Playwright 视觉/语义回归、无外部请求）。作为后续 `/to-spec` 的输入。

## Answer

用户一轮 grilling 全盘采纳推荐：**以 `tokens.css` 为唯一真源，零新增依赖、零外部请求，CI 沿用既有硬闸门并在 Playwright 补语义/对比度/零外部请求断言，不引入 Lighthouse 或视觉回归截图基线依赖**。

**token 映射方案**
- 在 `src/styles/global.css` 引入 `design-system/spin-the-wheel/tokens.css`，用 Tailwind 4 `@theme inline` 把 `--color-*` 映射为语义工具类（`bg-background`、`text-foreground`、`bg-card`、`text-card-foreground`、`border-border`、`bg-accent`、`text-on-accent`、`ring-ring` 等）；间距/圆角/阴影沿用 token 刻度。
- 不复制第二份色值、不新增依赖；组件按 04/05/06 决策引用语义类，明暗两态由 `[data-theme="dark"]` / `.dark` 切换变量。

**自托管 Inter 落地与许可证**
- 复制 `D:/Fonts/Inter/Inter-Variable.woff2`（348,932 字节，OFL）到 `public/fonts/Inter-Variable.woff2`（路径稳定，便于 SW 预缓存）。
- 在 `global.css` 写 `@font-face`：`font-family: Inter`、`font-weight: 100 900`、`font-display: swap`，单文件不拆子集；`--font-heading` / `--font-body` 已指向 `Inter, system-ui, sans-serif`。
- 随字体附 OFL 许可声明文件；`check:licenses.mjs` 保持只扫 `package-lock.json` 不变。

**明暗主题切换机制**
- 现有 `Wheel` Theme 下拉在 `engine.setTheme()` 之外，同步把 `document.documentElement.dataset.theme` 设为 `light` / `dark` 以激活页面级 token；初始化按 localStorage 配置恢复，默认 `light`。
- 不自动跟随系统 `prefers-color-scheme`、不新增全局切换控件（避免 SSR 首屏闪烁与静态快照不一致）。

**PWA 缓存与许可证核查影响**
- `/fonts/Inter-Variable.woff2` 加入 `sw.js.ts` 的预缓存清单与缓存白名单，保证离线仍用自托管字体、无外部回退；PWA 其它逻辑与 `check:licenses.mjs` 不变。

**验收口径与 spec 交接**
- CI 硬闸门沿用：`npm run typecheck` → `npm test`（Vitest 引擎契约 + 02 的色板对比度纯函数核算）→ `npm run check:licenses` → `npm run build` → `npm run e2e`（Playwright）。
- Playwright 补断言：明暗两态关键文本/控件对比度 ≥4.5:1、CSS token 生效、响应式 375/768/1024/1440 无横向溢出与 44px 触控、`:focus-visible` 焦点环、零外部请求、FAQ/使用说明可见、静态 SEO 与禁用 JS 可见；不重复计算扇区色板对比度（归 Vitest）。
- Lighthouse 仅作发布前人工抽检、不进 CI；不引入视觉回归截图基线工具。

**实现指向（留待后续 `/to-tickets` → `/implement`，本票不改业务代码）**
- token 映射与 `@font-face` 落 `global.css`；字体文件与 OFL 声明落 `public/fonts/`；`data-theme` 同步落 `Wheel.astro` 主题切换；字体路径落 `sw.js.ts` 预缓存；Playwright 补验收断言。沿用既有两测试接缝，不新增接缝或依赖。
