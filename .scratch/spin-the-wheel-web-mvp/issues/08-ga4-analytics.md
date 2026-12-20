# 08: GA4 分析

**Status:** ready-for-agent
**Mode:** HITL
**Blocked by:** 02 首页转盘可旋转
**Spec:** [Spin the Wheel Web MVP spec](../spec.md)

## User stories

- 作为站点所有者，我想看到页面浏览与旋转事件，以便判断哪些工具页有效。
- 作为注重隐私的用户，我想分析不上传名单或转盘配置，以便学生数据保持本地。

## What to build

共享分析模块，基于直接 gtag 上报页面浏览与旋转事件；覆盖后续所有工具页；不上传用户名单与转盘配置；按适用隐私要求处理同意。

## Delivery scope

- 共享分析模块：页面浏览与旋转事件上报。
- 通过页面模板/共享布局覆盖当前与后续工具页，不逐页复制代码。
- 事件载荷不包含名单、选项内容或转盘配置。
- 按适用地区与政策处理隐私同意；不引入 GTM。

## Acceptance criteria

- [ ] 首页与已有工具页产生页面浏览事件；旋转产生关键事件。
- [ ] 网络请求中不含名单、选项内容或转盘配置。
- [ ] 隐私同意逻辑在需要时生效，用户拒绝后不发送分析事件。
- [ ] 未引入 GTM；分析模块可被后续工具页复用。
- [ ] 项目仍可构建、运行和测试。

## Testing strategy

- Playwright 接缝：真实浏览器断言事件请求与载荷、同意开关行为。
- Vitest 接缝：不新增；沿用 02 的引擎契约。
- TDD RED → GREEN → REFACTOR。

## Non-goals

- GTM、广告像素、热力图、数据仓库、用户画像。

## Human checkpoint

- 需要 GA4 measurement ID、评估 ID 与隐私同意口径/适用地区要求，并提供给实现者。

## Note

- 隐私同意处理为本轮拆分中用户明确新增的范围，待下一轮回填 spec。

## Definition of done

- 验收标准全部通过；全量测试绿；无新增依赖；票状态改为 resolved。
