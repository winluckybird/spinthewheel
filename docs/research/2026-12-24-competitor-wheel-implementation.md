# 竞品转轮实现方式调研与本站优化清单

- 研究日期：2026-12-24
- 研究方法：一手来源优先——竞品官网与 FAQ、开源转盘内核 `CrazyTim/spin-wheel` 的 README 与本地 `node_modules/spin-wheel` 源码、本站源码；流量与市场定位沿用 `docs/research/2026-12-18-spin-the-wheel-opportunity.md`
- 适用范围：本站当前为 Astro SSG + Tailwind 4 + `spin-wheel@5.0.2` 的静态站点，硬约束见 `docs/adr/0001-web-mvp-tech-stack.md`（静态优先、本地优先、零外部请求、无新增运行时依赖、无账号/后端）

## 结论摘要

1. **渲染内核同质化**：三个头部竞品与本站都建立在「HTML5 Canvas 绘制扇区 + `requestAnimationFrame` 缓动旋转到目标条目」这一套实现上；本站用的 `spin-wheel@5.0.2`（CrazyTim，MIT）本身就是该模式的成熟开源实现，渲染方式不是差距所在（[CrazyTim/spin-wheel README](https://github.com/CrazyTim/spin-wheel)）。
2. **随机性上本站已达标，但欠缺「可验证」的表达**：本站 `secureRandom()` 使用 `crypto.getRandomValues()`（`src/lib/wheel-engine.ts:64-69`），与 wheelofnames 宣称的 `crypto.getRandomValues()` 驱动物理模拟一致（[wheelofnames.com](https://wheelofnames.com/)）；但竞品提供「Run 10,000 Spins」公开自检，本站没有把公平性做成可感知的信任资产。
3. **最突出的可用性缺陷是「无可见指针」**：`spin-wheel` 内核刻意不绘制指针（README 要求调用方自绘），本站仅设 `pointerAngle: 0`（`src/lib/wheel-engine.ts:91`）却未在 `Wheel.astro:25-32` 叠加 `overlayImage` 或 DOM 指针，用户无法直观判断转盘停在哪里；竞品的赢家弹窗/落点提示弥补了这一点。
4. **交互手感与结果反馈薄弱**：竞品普遍提供可配置旋转时长/速度、点击转盘或 `Ctrl+Enter` 旋转、经过扇区的 ticking 声、赢家弹窗/彩带/朗读/结果历史；本站固定 `900ms / 2 圈 / 默认 easeSinOut`（`src/lib/wheel-engine.ts:192`）、只有结束时一次正弦 beep（`src/components/Wheel.astro:125-137`）、无弹窗与历史（`Wheel.astro:139-144`）。
5. **画布呈现未吃满设计系统**：canvas 的 `itemLabelFont` 沿用库默认 `'sans-serif'`（`node_modules/spin-wheel/README.md:151`），自托管 Inter（`src/styles/global.css:4-10`）未作用于扇区文字；4 色循环色板在 >4 项时出现相邻同色（`src/lib/wheel-engine.ts:36-45,82-83`）；长标签仅被无限缩小无省略/换行/最小字号（`node_modules/spin-wheel/src/util.js:53-59`），1000 项时扇区亚像素。
6. **数据能力与课堂工作流是功能缺口**：竞品支持命名多轮盘、图片/CSV/Google Sheets 导入、单项颜色/权重/标签、淘汰/累积模式、嵌入与结果收集；本站仅支持单行文本 + `label|weight` 与单命名空间 localStorage（`src/lib/wheel-storage.ts:39-54,126-152`）、URL hash + JSON 分享（`src/lib/wheel-share.ts`）。
7. **隐私与零外部请求是本站的相对优势，划清了「不能照抄」的边界**：wheelofnames 使用 Firestore 云保存与 Google Sheets，pickerwheel 提供云文件、AI 生成、视频录制与广告/Premium，这些都与 ADR-0001 冲突。**优化应聚焦纯本地、零依赖的手感/反馈/数据韧性，而非补云端功能。**

## 一、竞品实现方式（一手证据）

### 1.1 wheelofnames.com（头部，月访问约 3,099 万）

| 维度 | 实现 | 来源 |
|---|---|---|
| 随机性 | 明确声明不用 `Math.random()`，由 `crypto.getRandomValues()` 生成高熵值并驱动物理模拟；提供「Run 10,000 Spins」浏览器内自检 | [wheelofnames.com](https://wheelofnames.com/) |
| 旋转与交互 | 点击转盘、点 Spin 或 `Ctrl+Enter`；可调 spin time（`/view?spinTime=3`）；`Customize` 中改颜色、声音、时长；支持权重条目 `{ text, color, weight }` | [wheelofnames.com](https://wheelofnames.com/)、[FAQ: Sharing](https://wheelofnames.com/faq/sharing) |
| 音频 | 150+ 授权音乐轨道与音效，可分别设定 ticking 与停止欢呼声 | [wheelofnames.com](https://wheelofnames.com/)、[FAQ: Sharing](https://wheelofnames.com/faq/sharing) |
| 分享/持久化 | 每次改动自动保存到本机；命名保存 `.wheel` 本地文件或 Firestore 云端；短链分享（点击 Share 时的快照）；`postMessage` / iframe / OBS 直播；`/view?entries=...&colors=...` URL 参数预填充 | [FAQ: Sharing](https://wheelofnames.com/faq/sharing) |
| 规模与扩展 | 转盘一次最多显示 1000 个名字，超出则随机抽样进入转盘；支持中心图片/背景图、多轮盘标签、仅可旋转模式、Google Sheets 导入 | [FAQ: Sharing](https://wheelofnames.com/faq/sharing) |

技术栈注：ADR-0001 记录该站为 Vue 3 + Quasar SPA（品牌流量后的规模选择）。

### 1.2 pickerwheel.com（月访问约 576 万）

| 维度 | 实现 | 来源 |
|---|---|---|
| 动作模式 | Normal（保留结果）/ Elimination（抽中后隐藏）/ Accumulation（累加抽中次数）三模式 | [pickerwheel.com](https://pickerwheel.com/) |
| 旋转行为 | 速度 lvl1–lvl10、时长 1s–30s、手动停止、随机初始角度、Shuffle | [pickerwheel.com](https://pickerwheel.com/) |
| 条目 | Main / Text 双模式，文本 + 图片混排、CSV 导入、按 `2,First Input` 设权重、单项 Label/Color、隐藏条目 `~...~` | [pickerwheel.com](https://pickerwheel.com/) |
| 结果与反馈 | 结果弹窗、Read Aloud 朗读、彩带、每次旋转录制视频（最近 10 次）、All Results/Scores 历史与分数汇总、结果链接与图片下载 | [pickerwheel.com](https://pickerwheel.com/) |
| 存储/分享 | 本地自动保存 + 云端文件（免费 15 / Premium 120）；访客分享链接、实时文件分享、收集结果仪表盘；iframe 嵌入；AI 生成条目 | [pickerwheel.com](https://pickerwheel.com/) |

### 1.3 开源内核 `spin-wheel@5.0.2`（本站与大量竞品共用）

来源：[CrazyTim/spin-wheel README](https://raw.githubusercontent.com/CrazyTim/spin-wheel/master/README.md)、本地 `node_modules/spin-wheel/src/wheel.js`。

- 纯 Vanilla ES6、无依赖、Canvas 2D 绘制，`ResizeObserver` 响应式，`pixelRatio` 默认取 `devicePixelRatio`。
- 动画：`spinToItem(index, duration, spinToCenter, numberOfRevolutions, direction, easingFunction)`，默认 `easeSinOut`；另有 `spin()`/`spinTo()` 与基于 `rotationResistance` 的动量旋转；`onSpin`/`onCurrentIndexChange`/`onRest` 事件。
- **内核刻意不提供**：内置指针（需 `pointerAngle` + `overlayImage`/DOM 叠加）、声音（README 建议用 `onCurrentIndexChange` 自行播放 ticking）、彩带、赢家弹窗、结果持久化、分享。这些全部由宿主应用实现——即竞品的差异化几乎都落在「内核之上的交互层与数据层」。
- README 提醒：有实际价值的奖品应用应由后端计算中奖条目（本站为本地隐私优先、无后端，属于有意取舍的例外）。

## 二、本站当前实现盘点（带证据）

| 能力 | 现状 | 文件与行号 |
|---|---|---|
| 引擎/渲染 | `spin-wheel@5.0.2` Canvas，`createWheelEngine` 薄封装 | `src/lib/wheel-engine.ts:71-107` |
| 随机性 | `crypto.getRandomValues()`（回退 `Math.random`）| `src/lib/wheel-engine.ts:64-69` |
| 指针/画布 | 仅设 `pointerAngle: 0`，未绘制指针；canvas 字体沿用库默认 `'sans-serif'` | `src/lib/wheel-engine.ts:88-94`；`src/components/Wheel.astro:25-32`；`node_modules/spin-wheel/README.md:97,151` |
| 旋转动画 | 固定 `spinToItem(index, 900, true, 2, 1)`，默认 `easeSinOut` | `src/lib/wheel-engine.ts:186-197` |
| 声音 | 停止时单个 660Hz 正弦 beep（120ms），无 ticking | `src/components/Wheel.astro:125-137,139-144` |
| 条目 | 文本 + `label|weight`，最多 1000 条、标签 ≤100 字符 | `src/lib/wheel-storage.ts:23-24,39-54,88-101` |
| 持久化 | 单命名空间 localStorage 自动保存（无多轮盘/命名保存）| `src/lib/wheel-storage.ts:27-29,126-152` |
| 分享 | base64url JSON 挂 `#wheel=`，上限 8000 字符 + JSON 导入导出 | `src/lib/wheel-share.ts:3-5,26-29,40-64` |
| 已具备的体验 | no-repeat、remove winner、静音、全屏、Large text 118%、明暗下拉、9 个预设页、FAQ/How to use、PWA 离线与自托管 Inter | `src/components/Wheel.astro:46-78,209-255`；`src/pages/en/index.astro`；`src/pages/sw.js.ts:42` |
| 无障碍 | 44px 触控、`:focus-visible` 3px、稳定可访问名称、`role="status"` 播报、明暗 ≥4.5:1 | `src/styles/global.css:53-64`；`tests/e2e/redesign-acceptance.spec.ts` |
| 生产分析 | GA4 未启用；同意条常隐 | `src/lib/analytics.ts`；`docs/adr/0001-web-mvp-tech-stack.md` |

## 三、目前需要优化的地方（按优先级）

> 所有建议均以「纯本地、零外部请求、无新增运行时依赖、不破坏静态可抓取与现有无障碍契约」为前提；属于后续 effort，需走 `/to-spec` → `/to-tickets` 而非直接改本轮视觉重设计代码。

### P0 — 落点可读性、旋转手感与结果反馈（感知最强、成本最低）

1. **补上可见指针（最高优先级）**：`spin-wheel` 不内置指针（`node_modules/spin-wheel/README.md:97`），本站仅设 `pointerAngle: 0`（`src/lib/wheel-engine.ts:91`）却未绘制（`Wheel.astro:25-32`）。可用纯 CSS/DOM 在画布顶部叠加一个指向 `pointerAngle` 的指针（无需新增 SVG 图标或依赖，符合「无图标」决策的精神可再确认），让用户随时看清落点。
2. **可配置旋转行为**：把硬编码 `900ms / 2 圈` 暴露为设置（时长如 1–5s、转数、缓动），并支持 `Ctrl+Enter` / 点击转盘旋转；内核 `spinToItem` 与 `onSpin` 已提供全部能力（`src/lib/wheel-engine.ts:192`），仅缺 UI 层。旋转动画应尊重 `prefers-reduced-motion`（目前仅 CSS 过渡覆盖，`global.css:207-217`）。
3. **ticking 音效与更丰富的结束音**：利用 `spin-wheel` 的 `onCurrentIndexChange` 在指针越过扇区时播放短促 tick，替代现在「静默旋转 + 单次 beep」（`Wheel.astro:125-144`）；全部用 Web Audio 合成，保持零外部音频资源，并在组件卸载时释放 `AudioContext`。
4. **画布文字与配色吃满设计系统**：给内核设置 `itemLabelFont` 为自托管 Inter（`wheel-engine.ts:88-94`，现沿用 `'sans-serif'`）；把 4 色循环（`36-45`）改为按扇区数生成不相邻同色的色板；对长标签加省略/换行/最小字号保护（`wheel-storage.ts:23` 允许 100 字符，现仅无限缩小）。
5. **结果呈现与庆祝**：增加赢家强调、轻量彩带（纯 CSS/Canvas，无新增依赖）、结果朗读（`speechSynthesis`）、短时结果历史/计数；当前 `engine.subscribe` 只改 `resultOutput.textContent`（`Wheel.astro:139-144`）。

### P1 — 公平性透明化、数据韧性与投影体验（差异化 + 信任）

6. **可验证公平性**：本站已用 CSPRNG，但缺少对外表达。可加「随机性说明 + 浏览器内 10,000 次分布自检」页，对标 wheelofnames 的 self-test；纯本地计算、零请求，且与「教师/课堂公平点名」定位高度契合。
7. **多轮盘与命名保存**：当前 `keyFor(namespace)` 把存储锁死在单命名空间（`src/lib/wheel-storage.ts:27-29`），扩展为 localStorage 内的多命名配置 + 切换，可对齐 wheelofnames/pickerwheel 的「命名保存」，且完全本地；同时持久化 no-repeat / large text 等当前未保存的状态（`wheel-storage.ts:3-8`）。
8. **分享链接韧性**：`MAX_HASH_LENGTH = 8000`（`src/lib/wheel-share.ts:4`）在长名单下会直接报 `Shared link is too long to use.`，且 `WheelShare.astro:136-142` 在编码前不校验长度，会生成无法解码的链接；应编码端即校验并给出提示、提供压缩编码或引导导出 `.wheel`/JSON 文件。
9. **纯画布投影模式**：当前 fullscreen 作用于整个 section（含输入框与按钮）且侧栏硬编码 `22rem`（`Wheel.astro:233-243`、`global.css:224-238`），不是干净的课堂投屏视图；可改为仅放大画布 + 结果区，并区分存储配额错误（`withStore` 现把所有异常含 `QuotaExceededError` 归并为一条 `UNAVAILABLE`，`wheel-storage.ts:111-124`）。

### P2 — 课堂效率与无障碍细节

10. **导入与批量编辑**：支持 CSV/多行粘贴去重、按 `label|weight` 可视化调权重；`parseOptionsText` 现不 trim 标签、不限制行数（`wheel-storage.ts:39-54`），`Wheel.astro:36-43` 仅纯文本框且无单项颜色/标签。
11. **消除态扩展与无障碍暴露**：把已有 `noRepeat` 与 `removeWinner` 泛化为 elimination / accumulation 模式并展示累计次数（对标 pickerwheel 三模式）；canvas 现仅 `role="img" aria-label="Random selection wheel"`（`Wheel.astro:25-32`），选项与当前索引不暴露、无键盘旋转入口，开启 no-repeat 还会置 `wheel.isInteractive=false` 禁用拖拽（`wheel-engine.ts:164-169`），且一轮结束静默清空 `drawnIndices`（`125-128`）——需补键盘旋转入口与状态播报。
12. **工具页分享能力与视觉一致性**：`WheelShare` 仅首页有（`index.astro:39-41`），9 个工具页无分享/导出/导入（`ToolPage.astro:24-32`）；code-review 已指出状态提示统一改为 `text-muted-foreground` 后错误态不可辨识（`Wheel.astro:77`、`WheelShare.astro:33`，违反 `.scratch/ui-redesign/issues/10-shared-components-token-reskin.md`「错误态保持可辨识」）；`PwaRegistration.astro:1` 仍为 `bg-slate-900 text-white` 未 token 化。

### 明确不建议照抄（与硬约束/定位冲突）

- Firestore 云保存、账号、Google Sheets/OAuth、Unsplash 外部图片、AI 生成、第三方音效库、广告与 Premium、iframe/REST API、GA4 重新启用——均违反 ADR-0001 的本地优先/零外部请求/无后端/无新增依赖，或超出 spec 范围（`.scratch/ui-redesign/spec.md` Out of Scope）。
- 重写 Canvas 引擎为 SVG/DOM 或自研内核——ADR-0001 已否决，且 `spin-wheel` 不是瓶颈。

## 来源清单

- [wheelofnames.com 首页](https://wheelofnames.com/)（随机性声明、功能清单）
- [wheelofnames.com FAQ — Sharing](https://wheelofnames.com/faq/sharing)（URL 参数、存储、分享、1000 上限、音效）
- [pickerwheel.com 首页](https://pickerwheel.com/)（三模式、设置、结果历史、存储与分享）
- [CrazyTim/spin-wheel README](https://raw.githubusercontent.com/CrazyTim/spin-wheel/master/README.md)（API、Canvas/响应式、无内置声音与指针）
- [CrazyTim/spin-wheel Releases](https://github.com/CrazyTim/spin-wheel/releases)（5.0.2 版本）
- `docs/research/2026-12-18-spin-the-wheel-opportunity.md`（市场与流量定位）
- `docs/adr/0001-web-mvp-tech-stack.md`、`src/` 本地源码（本站实现现状）
