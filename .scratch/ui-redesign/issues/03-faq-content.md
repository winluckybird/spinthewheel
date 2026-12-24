# 03: FAQ 与使用说明内容决策

**Type:** grilling
**Status:** resolved
**Blocked by:** 01 设计系统基线（Design System Baseline）

## Question

确定「增补 FAQ / 使用说明」的内容范围与口径：哪些页面出现（首页 + 10 个工具页模板？）、FAQ 问题清单与答案要点、使用说明的语气与长度、是否随工具页预设差异化。须符合「内容扩展、不引入新功能」的边界，并为 i18n 结构（首发英文）预留文案键。

## Answer

用户经两轮 grilling 确认：**全站共享一份 FAQ 与使用说明，仅落在首页；工具页只保留已有差异化 intro/useCases，不重复 FAQ**。属内容扩展，不引入新功能、不新增脚本/依赖，首发英文、预留 i18n 扁平文案键。

**落地页面范围与区块顺序**
- 首页：`转盘 → 分享 → How to use → FAQ → ToolLinks`；FAQ 用原生 `<details>/<summary>` 默认折叠，但问题与答案全文写在静态 HTML 内（禁用 JS 仍可见、可抓取），不新增脚本。
- 9 个工具页：维持各自 `intro` / `useCases` 差异化静态正文，不放 FAQ、不放 How to use；`ToolPage.astro` 两个硬编码小标题改为读 `en.json` 键，其中 `Classroom ideas` 改为中性标题 `Ways to use it`，以适配 Yes/No 等非教学场景。

**使用说明（How to use）**
- 3 步有序列表：① 输入或粘贴选项（一行一个）→ ② 点击 Spin 或拖动转盘 → ③ 本地保存或分享结果；第二人称、简洁、无营销腔。

**FAQ 问题清单与答案要点（6 题，1–2 句，面向教师、平实语气，全部基于既有功能）**
1. `privacy` — 我的名单会上传吗？→ 不会，选项与配置只存在浏览器 localStorage，无账号、无服务器。
2. `offline` — 断网还能用吗？→ 可以，已访问的工具页由 PWA 缓存，离线可打开并旋转。
3. `share` — 怎么把配置发给同事？→ 用 Share 生成链接，或导出/导入 JSON。
4. `weight` — 能设置某个选项更容易被抽中吗？→ 可以，用 `label|weight` 设权重（默认 1）。
5. `no-repeat` — 怎样避免同一个人被连续抽中？→ 姓名页开 No repeat，一轮内不重复，可删除中奖选项。
6. `accessibility` — 支持键盘和投屏吗？→ 支持键盘操作、结果播报、明暗主题与全屏友好的大控件。

**文案键约定（沿用 `en.json` 扁平点分风格，语义化 slug，不引入嵌套）**
```
home.usage.title                 = "How to use"
home.usage.step1 / step2 / step3 = 3 步说明
home.faq.title                   = "Frequently asked questions"
home.faq.<slug>.q / .a           = privacy / offline / share / weight / no-repeat / accessibility 共 6 组
tools.section.intro              = "How this wheel helps"
tools.section.useCases           = "Ways to use it"
```

**实现指向（留待后续 `/to-spec` → `/to-tickets` → `/implement`，本票不改业务代码）**
- 首页新增 How to use 与 FAQ 区块读 `home.*` 键；`ToolPage.astro` 替换两个硬编码标题读 `tools.section.*`。
- 沿用 Playwright 页面级接缝验证静态可见性、禁用 JS 可见与零外部请求；不新增测试接缝或依赖。
