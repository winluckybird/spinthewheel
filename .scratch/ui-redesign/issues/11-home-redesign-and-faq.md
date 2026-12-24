# 11: 首页 tool-first 重设计与 FAQ / 使用说明内容

**What to build:** 首页以转盘为视觉主角，并按决策顺序呈现紧凑页头、转盘、分享、3 步使用说明、6 题 FAQ 与工具内链；所有视觉取值引用设计系统 token，FAQ 与使用说明作为内容扩展落地，不引入新功能。FAQ 用原生折叠元素默认折叠但全文写在静态 HTML 内（禁用 JavaScript 仍可见、可抓取），文案全部来自英文 JSON 文案层的语义化键。

**Blocked by:** 10 共享组件 token 换肤与纯 CSS 交互规范

**Status:** ready-for-agent

**Spec:** [UI 重设计 Spec](../spec.md)；决策依据 `issues/03-faq-content.md`、`issues/04-home-redesign.md`

- [ ] 首页顺序为 `紧凑页头（h1 + 一行描述）→ Wheel（首屏主角）→ WheelShare → How to use → FAQ → ToolLinks`，不设独立 hero、不放大标题；同意条仍由共享布局置于页面底部、非阻塞。
- [ ] 各区块 card 表面、边框、圆角、阴影、CTA 与焦点环均引用 token；明暗沿用转盘现有主题下拉，不新增全局切换控件。
- [ ] How to use 为 3 步有序列表（输入或粘贴选项 → 旋转 → 本地保存或分享），第二人称、简洁无营销腔，读 `home.usage.title` 与 `home.usage.step1/2/3`。
- [ ] FAQ 6 题覆盖隐私、离线、分享、权重、不重复、无障碍与投屏，答案 1–2 句平实语气且全部基于既有功能，读 `home.faq.title` 与 `home.faq.<slug>.q/.a`（privacy / offline / share / weight / no-repeat / accessibility）；原生 `<details>` 默认折叠、静态 HTML 全文可见、纯 CSS 过渡并遵循 `prefers-reduced-motion`。
- [ ] 保留静态首屏 SEO 内容、禁用 JavaScript 可见性、44px 触控、`:focus-visible`、稳定可访问名称、结果播报与响应式 375/768/1024/1440 无横向溢出；零外部请求、无新增依赖。
