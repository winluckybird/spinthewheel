# Spin the Wheel / Classroom Tools 市场与 SEO 机会研究

- 研究日期：2026-12-18
- 研究对象：Flippa 项目 "Spin it Wheel"（Web + iOS，面向教师）引出的「随机转盘 / 教师课堂工具集合」方向
- 研究方法：一手来源优先（竞品官网与 sitemap、GitHub 仓库与 npm 下载数据、Semrush 免费公开流量页、搜索引擎结果快照）；Flippa 原始售卖页本次访问返回 HTTP 403，未能独立核验其财务数据

## 结论摘要

1. **通用随机转盘是一个已经高度集中的头部市场。** 2026 年 11 月，wheelofnames.com 月访问约 3,099 万，pickerwheel.com 约 576 万，spinthewheel.io 约 1,022 万；三者自然搜索流量分别约 758 万、190 万、280 万，且几乎不买付费搜索流量（[Semrush: wheelofnames.com](https://www.semrush.com/website/wheelofnames.com/overview/)、[Semrush: pickerwheel.com](https://www.semrush.com/website/pickerwheel.com/overview/)、[Semrush: spinthewheel.io](https://www.semrush.com/website/spinthewheel.io/overview/)）。
2. **Flippa 项目（月页面浏览约 2,282、月收入约 $57）与头部竞品相差 4–5 个数量级**，更像是一个微型副业产品，而不是被验证的高增长赛道。其 96% 利润率主要来自极低运营成本，不代表需求规模或获客能力。
3. **SEO 上不建议正面争夺 "spin the wheel" / "wheel of names" / "wheel spinner" 等头部词。** 这些词由权威分 55–69、引用域名 9.5K–12.7K 的头部站点占据第 1–2 名，且头部词的点击高度集中在品牌域名。
4. **长尾课堂词仍有空位，但已经被大量小型新站和程序化站点围攻。** "classroom reward wheel" 的结果页由 getbellkit.com、wheelanswer.com、spinthecrocodile.com、spindewheel.com 等中小站占据，而非三大头部；"spin the wheel 1-100" 则已有 spinthewheel.io、spinthewheel.app、spinpicker.io、unbiasedwheel.com 等一批程序化页面。进入门槛低，但同质化极快、护城河也低。
5. **spinthewheel.io 是程序化 SEO 打法的现成样本：** 英文 sitemap 有 197 个 URL，另有 20 个语言 sitemap（robots.txt 列出的本地化目录），其中德语、西语 sitemap 各 138 个 URL；覆盖 1–100 数字、1–1000、主题学生转盘、数学、词汇、游戏等预设页（[sitemap.xml](https://spinthewheel.io/sitemap.xml)、[robots.txt](https://spinthewheel.io/robots.txt)、[de sitemap](https://spinthewheel.io/de/sitemap.xml)、[es sitemap](https://spinthewheel.io/es/sitemap.xml)）。
6. **开源可复用资产成熟且便宜：** CrazyTim/spin-wheel（MIT，351 stars，npm 月下载约 18,930）可直接作为转盘内核；momander/wheel-spinner、icelam/random-name-picker、alsatianco/spin-the-wheel 可作产品与交互参考。技术实现不是壁垒，分发与差异化才是。
7. **如果要做，建议放弃“通用转盘工具集合”，改为极窄的教师工作流产品：** 例如课堂管理套件（点名 + 分组 + 计时 + 座位表 + 计分板），强调学生名单本地保存/隐私、离线 PWA、免广告、课堂投屏与课程预设。先用落地页/关键词验证和付费意愿测试，再投入开发；iOS App 与账号/支付放到验证之后。

## 一、竞品流量与关键词证据

### 1.1 三家头部产品对比（2026 年 11 月，Semrush 估算）

| 指标 | wheelofnames.com | pickerwheel.com | spinthewheel.io |
|---|---|---|---|
| 月访问量 | 30.99M | 5.76M | 10.22M |
| 环比 | +1.6%（10 月 30.50M） | +6.71%（10 月 5.40M） | +8.52%（10 月 9.42M） |
| 全球排名 | 1,386 | 9,471 | 5,135 |
| Authority Score | 69 | 55 | 62 |
| 自然搜索流量 | 7.58M（+13%） | 1.9M（+6.11%） | 2.8M（+29.58%） |
| 付费搜索流量 | 0 | 0 | 0 |
| 引用域名 | 12.69K（+6%） | 9.51K（+10.5%） | 11.12K（+19.61%） |
| 每次访问页数 | 1.64 | 3.47 | 1.84 |
| 平均访问时长 | 11:10 | 14:04 | 6:45 |
| 跳出率 | 80.87% | 81.55% | 71.39% |
| 桌面流量来源 | Direct 37.78%；google.com 22.4% | Direct 43.25%；google.com 21.02% | Direct 30.56%；google.com 29.27% |
| 流量前五国家 | 美国 44.23%、越南 7.13%、英国 5.83%、菲律宾 4.42%、新加坡 3.92% | 美国 49.73%、印度 16.25%、英国 4.59%、加拿大 3.05%、新加坡 2.83% | 美国 27.31%、巴西 9.98%、西班牙 6.15%、法国 4.67%、德国 4.52% |

来源：[Semrush wheelofnames.com](https://www.semrush.com/website/wheelofnames.com/overview/)、[Semrush pickerwheel.com](https://www.semrush.com/website/pickerwheel.com/overview/)、[Semrush spinthewheel.io](https://www.semrush.com/website/spinthewheel.io/overview/)。以上为第三方模型估算，并非各站第一方 Stats；三页对同一关键词的搜索量解析存在轻微不一致（例如 "spin the wheel" 分别显示 1M 与 3.1M），宜作为量级参考。

### 1.2 头部自然关键词（Semrush 公开页，2026 年 11 月，美国）

| 站点 | 关键词 | 搜索量（估算） | 排名 | 贡献流量占比 |
|---|---|---|---|---|
| wheelofnames.com | wheel of names | 1.1M | 1 | 36.67% |
| wheelofnames.com | spin the wheel | 1M | 2 | 6.05% |
| wheelofnames.com | google spinner | 301K | 1 | 3.42% |
| wheelofnames.com | wheel spinner | 301K | 1 | 3.42% |
| wheelofnames.com | wheel | 450K | 1 | 2.72% |
| pickerwheel.com | spin the wheel | 3.1M | 1 | 9.58% |
| pickerwheel.com | random number generator | 1.5M | 3 | 7.71% |
| pickerwheel.com | picker wheel | 74K | 1 | 6.91% |
| pickerwheel.com | yes or no / yes or no wheel | 135K / 135K | 1 / 1 | 3.91% / 3.91% |
| spinthewheel.io | spin the wheel | 1M | 1 | 39.2% |
| spinthewheel.io | wheel spinner | 301K | 2 | 6.28% |
| spinthewheel.io | spin a wheel | 110K | 1 | 4.31% |
| spinthewheel.io | google spinner | 301K | 2 | 3.9% |
| spinthewheel.io | wheel of names | 1M | 3 | 2.84% |

来源同上（Semrush 各站 overview 页）。这些关键词的 CPC 估算仅约 $0.01，说明其商业搜索价值极低，流量几乎只能依赖展示广告、增值订阅或极低单价内购变现。

### 1.3 头部站点的 SEO 页面结构

- **wheelofnames.com**：sitemap 仅有 7 个 URL（首页、FAQ、课堂使用、用户评价、隐私、条款、更新日志），没有大规模工具预设页（[sitemap.xml](https://wheelofnames.com/sitemap.xml)）。其主要流量依赖品牌头部词与用户分享的转盘页面（搜索结果中可见 `wheelofnames.com/zh-CN/<id>` 这类用户生成页），属于 UGC 长尾 + 品牌效应。
- **pickerwheel.com**：sitemap 共 42 个 URL，其中约 17 个 `/tools/*` 工具页（国家旗标测验、Instagram 评论选择、随机动物/颜色/国家/日期/图片/字母/MLB/NBA/NFL/数字/州/团队/Truth or Dare/Yes-No）和 12 篇 blog（[sitemap-0.xml](https://pickerwheel.com/sitemap/sitemap-0.xml)）。少数高流量工具页 + 单一核心转盘应用。
- **spinthewheel.io**：中英 sitemap 197 个 URL，包含 57 个 `/article/*`、大量 `random-number-1-N`（1-3 到 1-1000）、`random-student-*` 主题页、数学/词汇/游戏/体育/决策类工具页（[sitemap.xml](https://spinthewheel.io/sitemap.xml)）。另通过 `/de/`、`/es/` 等 20 个语言目录做本地化（[robots.txt](https://spinthewheel.io/robots.txt)），其中 de、es 的 sitemap 各 138 个 URL。这是典型的「共享引擎 + 预设数据 + 程序化落地页 + 多语言」打法，且已被头部玩家规模化执行。

## 二、SEO 竞争格局判断

### 2.1 头部词：竞争极高，不宜正面进入

- 三个头部站占据 "spin the wheel" / "wheel of names" / "wheel spinner" / "google spinner" 等词的第 1–2 名，引用域名均超过 9,500 个，月访问量 576 万–3,099 万（来源：上文三个 Semrush 页面）。
- 直接访问占比 30%–43%，说明品牌复访已经是重要护城河；新站没有品牌词，只能从长尾开始。
- 搜索结果快照（2026-12-18 检索）中，"spin the wheel" 结果页出现 spinthewheel.io、spinthewheel.app、spinandwheel.com 等多个高权重站点；"wheel of names" 结果页出现 wheelofnames.com 及 namesonwheel.com、wheel-ofnames.com 等模仿型域名，新站难以插入头部。

### 2.2 长尾词：有机会，但已被大量小站复制

以下为本次搜索引擎检索结果快照（非严格排名的 SERP 审计，会随地区/个性化变化）：

| 关键词 | 结果页中出现的主要站点 | 解读 |
|---|---|---|
| spin the wheel names | spinthewheel.io、spinandwheel.com、spinthewheel.app、wheelofnames.com、perkadoo.com、spinthewheelname.com | 头部站与大量垂直模仿站并存，单词长尾已被覆盖 |
| spin the wheel 1-100 | spinthewheel.io、spinthewheel.app、randwheelgame.com、spinpicker.io、tryspinthewheel.app、wheel-names.com、unbiasedwheel.com | 数字范围预设页是明显红海，已程序化竞争 |
| classroom reward wheel | getbellkit.com、wheelanswer.com、spinthecrocodile.com、spindewheel.com、classroomquicktools.com、wheelspinner.org、tools.openeducat.org | 头部三站未占位，中小站可进入；但同类小站数量多、壁垒低 |
| random student picker | randompicker.com、listrandomizer.org、random-group-generator.com、pickforme.top、igotrandom.com、spinthewheelweb.com、randomstudentpicker.online | 结果分散，仍处于碎片化竞争，但商业价值与留存需验证 |

**判断：**

- "classroom reward wheel" / "random student picker" 这类课堂词尚未被三大站垄断，存在自然流量切口；但入局者众多、复制容易，仅靠“又一个转盘 + 预设页”难以形成长期优势。
- "spin the wheel 1-100" 等热门数字预设词已被多站程序化覆盖，单独为这类词建站胜率低；更适合作为差异化产品里的辅助页面，而不是主打。
- 需要补足 Ahrefs/Semrush 付费数据：精确月搜索量、Keyword Difficulty（KD）、CPC、SERP 前 10 的 DR/外链分布，才能量化可获得的流量上限。

### 2.3 国际化与本地化机会

- spinthewheel.io 已覆盖 20 个语言目录，且在美/巴/西/法/德均有流量分布（[Semrush spinthewheel.io](https://www.semrush.com/website/spinthewheel.io/overview/)），说明本地化流量确实存在，但头部玩家已经布局。
- 用户提供的 Google Trends CSV（挪威、瑞典）显示 `spin the wheel names` 在瑞典搜索热度 100、增长 +180%，在挪威热度 100、+3%；`spin the wheel custom` 两国均增长；`spin the wheel letters` 在瑞典 +4100%（低基数）；`lykkehjul`（挪威语“幸运转盘”）在挪威 Breakout。但 Trends 只给相对热度，不能推导绝对搜索量。
- 更合理的本地化切法是「小语种 + 教师垂直工具」而不是单纯翻译转盘：挪威语、瑞典语、丹麦语、荷兰语等小语种课堂工具的竞争可能更低，但市场规模也小，必须先用本地化关键词量验证。

### 2.4 对 Flippa 项目的重新评估

- 售卖页本次访问返回 403，以下仅能引用用户提供的数据：月页面浏览 2,282、月收入约 $57.29、月利润约 $55、一次性 $7.99 定价、MAU 约 1,900、经营 11 个月、月新增 1,500+。
- 与头部站点相比（月访问 576 万–3,099 万），这个项目的流量规模约相当于头部竞品的 0.007%–0.04%，收入规模只是验证了“转盘工具能收一点钱”，远不足以证明存在可复制的高增长机会。
- 96% 利润率说明静态工具站边际成本极低，但反过来也意味着门槛低、竞争者众；决定成败的是获客与留存，而不是成本。
- $7.99 一次性买断与头部免费网页版直接竞争；除非 iOS App 提供显著更好的课堂体验（离线、隐私、投屏、无广告、名单管理、模板），否则用户没有理由付费。

## 三、可复用的开源项目

数据快照：2026-12-18，来源为 GitHub API 检索与各仓库 README。

| 仓库 | Stars | License | 技术栈 | 价值与注意点 |
|---|---:|---|---|---|
| [CrazyTim/spin-wheel](https://github.com/CrazyTim/spin-wheel) | 351 | MIT | Vanilla JS (ES6)，Canvas，无依赖 | 最成熟的转盘组件：拖拽/惯性、缓动、主题、图片/权重、事件回调；npm 包 `spin-wheel` 最近一月下载 18,930 次（[npm API](https://api.npmjs.org/downloads/point/last-month/spin-wheel)）。可作为 MVP 转盘内核 |
| [momander/wheel-spinner](https://github.com/momander/wheel-spinner) | 170 | Apache-2.0 | JavaScript Web App | 完整随机点名 Web 应用（参与者列表、随机抽取等）；README 标注非 Google 官方支持产品，部署偏 Google Cloud，近期无推送（2023-01 后），更适合作为功能参考 |
| [icelam/random-name-picker](https://github.com/icelam/random-name-picker) | 159 | MIT | TypeScript，Web Animations，AudioContext | 简单的 HTML5 随机点名器，代码轻量；npm 包 `random-name-picker` 近一月下载 223 次（[npm API](https://api.npmjs.org/downloads/point/last-month/random-name-picker)）。适合参考交互与音效实现 |
| [mihailgaberov/Wheel-of-Names](https://github.com/mihailgaberov/Wheel-of-Names) | 20 | MIT | TypeScript | "Build Your Own Wheel of Names" 项目，适合作为参考实现或教学模板 |
| [alsatianco/spin-the-wheel](https://github.com/alsatianco/spin-the-wheel) | 4 | MIT | Vanilla JS，Canvas，PWA，IndexedDB | 与目标高度吻合：local-first、无后端、课堂/抽奖、加密随机、淘汰模式、加权、多语言 UI、离线 PWA；但 star 很少，建议作为架构参考而非直接依赖 |
| [inlinestyle/wheel](https://github.com/inlinestyle/wheel) | 8 | 无 License | JavaScript | **无 license 不可合法复用**（开源展示不等于可商用授权） |

注意：GitHub 上星标较多的 "WheelPicker" 类项目（如 Android 滚轮选择器）是移动端 UI 控件，与幸运大转盘无关，搜索时容易混淆。另有大量无 license 的 Wheel of Names 克隆仓库，不可直接商用。

**结论：** 转盘核心实现已有 MIT 组件，开发门槛低、约 8–13 天的 MVP 估算合理；但“能用开源快速做出来”不是竞争优势，因为竞争对手同样可以。

## 四、产品与商业建议

### 4.1 不建议的方向

- 通用转盘站（对标 wheelofnames.com / spinthewheel.io）：头部品牌与权重壁垒过高，头部词点击集中在品牌页，流量获取成本高。
- 单纯复制「数字 1-100 / Yes or No / 名字转盘」等程序化预设页：spinthewheel.io 等已经批量覆盖，且内容同质化。
- 一开始就做账号系统、数据库、支付、班级管理：在没有验证留存和付费意愿前增加复杂度。

### 4.2 建议验证的窄切口

- **教师课堂工作流套件**：把随机点名（不重复抽取）、随机分组、课堂计时器、奖励转盘、座位表生成、计分板组合起来，让教师每节课反复使用，而不是一次性抽签。
- **隐私优先、local-first**：学生名单只存在浏览器本地（目前 alsatianco 项目已做到），不收集学生数据、不强制登录；对学校和家长是明确卖点，也降低合规成本。
- **课堂场景深度优化**：投影/全屏、大字体、键盘快捷键、离线 PWA、无广告（或可付费去广告）、音效与奖励模板、自然拼读/词汇/数学等课程标准预设。
- **可选的 iOS 原生 App 付费层**：在 Web 验证后，针对课堂 iPad/iPhone 场景做 $7.99–$9.99 一次性买断或低价年费；必须提供网页版没有的离线稳定性、投屏体验、班级名单管理。
- **本地化作为增量渠道**：先做英语核心词，再用挪威语/瑞典语/丹麦语等小语种长尾做低成本扩展，每个语言仅做经过验证的教师工具页，避免批量生成低质页面。

### 4.3 变现判断

- 头部竞品关键词语 CPC 仅约 $0.01（Semrush 页面数据），广告变现主要看页面 RPM 与流量规模；用户之前假设 RPM $3–$10，需注意教育/儿童流量、地区结构和广告政策会影响实际 RPM。
- 付费点更可能在 **教师效率**（省时、名单/分组复用、模板、无广告、离线、跨设备同步），而不是“转盘本身”；建议先用简单落地页、模板包或 presale 验证付费意愿，再决定是否开发账号与支付。

## 五、下一步验证清单（按优先级）

1. **关键词量与难度**：用 Ahrefs/Semrush 导出美国、英国、加拿大、澳大利亚的 `classroom reward wheel`、`random student picker`、`classroom timer`、`random group generator for teachers`、`seating chart generator`、`student name picker`、`spin the wheel names`、`yes or no wheel` 的月搜索量、KD、CPC、SERP 前 10 的 DR/外链。
2. **小站外链审计**：抽查 `classroom reward wheel` 结果页中的 getbellkit.com、wheelanswer.com、spinthecrocodile.com、wheelspinner.org 等站点，确认其域名新老、内容质量、外链来源与流量量级，判断“中小站可排上去”的原因。
3. **需求验证实验**：做一个 1–2 页的高保真落地页（例如课堂点名 + 分组 + 计时器），投放少量搜索广告或发布到教师社区，测试注册/留下邮箱/预购意愿，再决定是否开发。
4. **竞品付费研究**：确认 pickerwheel.com Premium 的实际定价与权益，以及 iOS App Store 上教师点名类 App 的定价、评分和评论痛点（本次未做 App Store 核验）。
5. **技术选型验证**：用 CrazyTim/spin-wheel 做原型，检查其与现代前端/Astro 的集成、移动端触控、投屏和图片/权重支持的边界。

## 六、公开验证补充与可执行方案

### 6.1 已完成的公开事实核验

- Picker Wheel 的公开定价页已核实：免费层 15 个文件存储、3 次/天标准 AI、10 条参与者结果、10 条自组队结果；Personalized 为年付 $60（公开页展示折扣后约 $5/月）、Professional 为年付 $120（约 $10/月）、Business 为年付 $300（约 $25/月）。公开权益以存储量、AI 次数、参与者结果、无广告和共享自定义为主；需要开发的并不是纯转盘。
- 公开 sitemap 可确认 spinthewheel.io 已覆盖大量课堂、名称抽取、分组、数学、写作和多语言相关页面，但这说明的是内容规模，不等于各页面都能带来稳定自然流量。
- 本轮 Bing 快照受到会话地区影响，返回了日本语化结果，不能作为美国、英国或澳大利亚的 SERP 排名证据。因此关键词月量、KD、CPC 和各地区 DR 排名仍保持「待付费工具补足」状态，不写入可验证结论。

### 6.2 验证顺序

1. 先验证需求：制作 1 个双版本落地页，分别强调「随机点名」和「课堂工作流」，只保留邮箱或预购按钮，不做账号和支付。
2. 再验证付费意愿：每个版本投放 $100–$150 以内的定向测试，分流到现有登录页，记录按展示、访问、邮箱提交和预购意愿四级漏斗。
3. 再验证关键词：美国、英国、加拿大、澳大利亚四地导出月搜索量、KD、CPC、SERP 前 10。只保留能同时满足「需求明确、非品牌词、前 10 有可进入的小站」的词。
4. 最后验证技术：以不重复抽取名单、随机分组、计时器、全屏投影、键盘快捷键和浏览器本地存储为 MVP；转盘仅作为一次性交互入口，不作为主要工作流。

### 6.3 MVP 与不做清单

**MVP 必做**

- 随机点名：一次抽取、不重复抽取、可重置整轮
- 随机分组：按人数或小组数分组、可重抽、可保存最近一次结果
- 课堂计时器：全屏、大字体、预设时长、结束提示
- 本地存储：名单与班级只保存在浏览器，不上传服务器
- 投屏体验：全屏、高对比、键盘快捷键、移动端触控
- PWA 离线：核心名单和计时器可在断网时继续使用

**首版不做**

- 用户账号、云同步、数据库、班级管理后台
- 支付、订阅、广告、AI 收入模型
- 通用转盘模板库和批量程序化 SEO 页面
- iOS 原生 App
- 多语言批量站点

### 6.4 推荐决策阈值

- 若落地页访问没有形成最低限度的邮箱/预购意愿，不进入开发。
- 若付费意愿主要集中在「转盘本身」，不进入工作流套件；继续验证其他窄需求。
- 若高意向地区集中在美国或英联邦英语市场，优先英语 MVP。
- 若某工作流词在四地都无稳定需求，停止该工作流并缩回「随机点名」单功能验证。
- 若小型需求验证页能稳定获得受众反馈，再进入本地 PWA 原型，且先验证留存而不是流量规模。

## 七、数据可信度与局限

- Semrush 的访问量、关键词量、Authority Score、引用域名均为第三方估算，不是第一方分析数据；本报告所有 Semrush 数字来自 2026-12-18 抓取的免费公开概览页（数据周期 2026 年 11 月）。
- 未获取 Keyword Difficulty、CPC 全量数据、SERP 精确排名与外链明细，这些需要付费工具；报告中「竞争程度」为基于 SERP 快照的定性判断。
- 搜索引擎结果快照可能受地点、个性化、搜索引擎数据来源影响，仅用于识别竞争格局，不构成精确排名审计。
- Flippa 原始页面返回 403，项目财务与流量指标仅来自用户提供文本，未独立核验。
- Google Trends 数据为相对热度，不能直接换算成绝对搜索量。
- 开源项目的 stars、forks、npm 下载量为 2026-12-18 快照，会持续变化；复用前需再次确认仓库 LICENSE 与最新维护状态。

## 八、主要来源

- Semrush 公开流量页：[wheelofnames.com](https://www.semrush.com/website/wheelofnames.com/overview/)、[pickerwheel.com](https://www.semrush.com/website/pickerwheel.com/overview/)、[spinthewheel.io](https://www.semrush.com/website/spinthewheel.io/overview/)
- 竞品站点与页面：[wheelofnames.com](https://wheelofnames.com/)、[pickerwheel.com](https://pickerwheel.com/)、[pickerwheel.com/tools/yes-or-no-wheel](https://pickerwheel.com/tools/yes-or-no-wheel/)、[spinthewheel.io](https://spinthewheel.io/)、[spinthewheel.io/wheel-of-names](https://spinthewheel.io/wheel-of-names)
- 竞品 sitemap / robots：[wheelofnames.com/sitemap.xml](https://wheelofnames.com/sitemap.xml)、[pickerwheel.com/sitemap/sitemap-0.xml](https://pickerwheel.com/sitemap/sitemap-0.xml)、[spinthewheel.io/sitemap.xml](https://spinthewheel.io/sitemap.xml)、[spinthewheel.io/robots.txt](https://spinthewheel.io/robots.txt)、[spinthewheel.io/de/sitemap.xml](https://spinthewheel.io/de/sitemap.xml)、[spinthewheel.io/es/sitemap.xml](https://spinthewheel.io/es/sitemap.xml)
- 开源仓库：[CrazyTim/spin-wheel](https://github.com/CrazyTim/spin-wheel)、[momander/wheel-spinner](https://github.com/momander/wheel-spinner)、[icelam/random-name-picker](https://github.com/icelam/random-name-picker)、[mihailgaberov/Wheel-of-Names](https://github.com/mihailgaberov/Wheel-of-Names)、[alsatianco/spin-the-wheel](https://github.com/alsatianco/spin-the-wheel)、[inlinestyle/wheel](https://github.com/inlinestyle/wheel)
- npm 下载量：[spin-wheel](https://api.npmjs.org/downloads/point/last-month/spin-wheel)、[random-name-picker](https://api.npmjs.org/downloads/point/last-month/random-name-picker)
- Flippa 原始项目页：[链接](https://flippa.com/14721481-spinner-wheel-web-ios-app-for-teachers-1-500-new-users-mo-3x-quarterly-growth-1-900-mau-barely-monetized-one-time-7-99-pricing-huge-upside)（2026-12-18 访问返回 403）
