# 08: 设计系统 token 映射与自托管 Inter 落地

**What to build:** 站点视觉由唯一设计系统 token 真源驱动、并加载自托管 Inter 可变字体，全站零外部请求、无新增依赖。全局样式层引入已产出的 `tokens.css` 并以 Tailwind 4 `@theme inline` 建立语义工具类映射；自托管 Inter 字体文件纳入仓库静态资产并附 OFL 许可声明；字体被加入离线预缓存清单与白名单，离线时也使用本地字体。

**Blocked by:** None (can start immediately)

**Status:** resolved

**Spec:** [UI 重设计 Spec](../spec.md)；决策依据 `issues/01-design-system-baseline.md`、`issues/07-token-implementation-mapping.md`

- [x] 全局样式层引入设计系统 token 文件，且以 `@theme inline` 映射出语义色类（`background` / `foreground` / `card` / `card-foreground` / `border` / `accent` / `on-accent` / `ring` 等），不复制第二份色值。
- [x] 自托管 Inter 可变字体文件随仓库分发，附 OFL 许可声明；`@font-face` 使用单文件、`font-weight: 100 900`、`font-display: swap`，不拆子集。
- [x] 字体纳入 Service Worker 预缓存清单与缓存白名单，离线时仍使用本地字体、不产生外部回退。
- [x] 页面加载的字体与样式请求均同源，零外部字体/图标/脚本请求；许可证核查脚本保持只扫 npm 依赖不变。
- [x] 类型检查、Vitest、许可证核查、构建、Playwright 全绿；无新增依赖；站点仍可构建、可运行、可测试。

## Comments

- `src/styles/global.css` 引入 `design-system/spin-the-wheel/tokens.css`，以 `@theme inline` 映射 16 个语义色、2 个字体族、7 档 spacing、4 档 radius、3 档 shadow；`:root` 的字体/背景/前景与 `:focus-visible` 环改引 `--font-body` / `--color-background` / `--color-foreground` / `--color-ring`。全屏白底与组件 slate 硬编码留待 10 票处理。
- 自托管 `public/fonts/Inter-Variable.woff2`（348,932 字节，OFL）+ `public/fonts/OFL.txt`；`@font-face` 单文件 `100 900`、`font-display: swap`。`sw.js.ts` 将字体纳入预缓存清单、缓存白名单与构建哈希输入（许可证文本不参与哈希，避免无谓失效）。
- `playwright.config.ts` 支持 `E2E_PORT` 覆盖（默认仍 4321），避免本地被其它工作区 dev server 占用端口；CI 未设该变量，行为不变。
- TDD：先写 4 个页面级 RED 用例（零外部请求/字体加载、token 生效、字体与 OFL 同源、SW 预缓存字体），再实现转 GREEN。
- `code-review`（固定点 `870a724`）发现并已修复：一处硬违规（断言 `/sw.js` 源码文本，违反 `CODING_STANDARDS.md`「Test behaviour through public seams」）改为真实离线取字体行为断言；补全 spacing/radius/shadow 的 `@theme inline` 映射；零外部请求覆盖工具页；收窄 SW 白名单到字体单文件、移除 OFL 从哈希输入；语义工具类渲染纳入断言。
- 判断保留：`sw.js.ts` 的 `cache.add(url).catch(() => undefined)` 沿用 07 票的健壮性设计，单个预缓存 URL 失败不阻断 SW 安装；离线字体可用性由 Playwright 真实离线用例守住。
- 全量验证（含 `CI=1`）：typecheck、Vitest 12 passed、check:licenses、build、Playwright 58 passed 全绿；lints 0；无新增依赖。`870a724 docs`、`bbb4494 feat`、`ee6ea67 fix`。
