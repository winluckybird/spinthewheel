# 08: 设计系统 token 映射与自托管 Inter 落地

**What to build:** 站点视觉由唯一设计系统 token 真源驱动、并加载自托管 Inter 可变字体，全站零外部请求、无新增依赖。全局样式层引入已产出的 `tokens.css` 并以 Tailwind 4 `@theme inline` 建立语义工具类映射；自托管 Inter 字体文件纳入仓库静态资产并附 OFL 许可声明；字体被加入离线预缓存清单与白名单，离线时也使用本地字体。

**Blocked by:** None (can start immediately)

**Status:** claimed

**Spec:** [UI 重设计 Spec](../spec.md)；决策依据 `issues/01-design-system-baseline.md`、`issues/07-token-implementation-mapping.md`

- [ ] 全局样式层引入设计系统 token 文件，且以 `@theme inline` 映射出语义色类（`background` / `foreground` / `card` / `card-foreground` / `border` / `accent` / `on-accent` / `ring` 等），不复制第二份色值。
- [ ] 自托管 Inter 可变字体文件随仓库分发，附 OFL 许可声明；`@font-face` 使用单文件、`font-weight: 100 900`、`font-display: swap`，不拆子集。
- [ ] 字体纳入 Service Worker 预缓存清单与缓存白名单，离线时仍使用本地字体、不产生外部回退。
- [ ] 页面加载的字体与样式请求均同源，零外部字体/图标/脚本请求；许可证核查脚本保持只扫 npm 依赖不变。
- [ ] 类型检查、Vitest、许可证核查、构建、Playwright 全绿；无新增依赖；站点仍可构建、可运行、可测试。
