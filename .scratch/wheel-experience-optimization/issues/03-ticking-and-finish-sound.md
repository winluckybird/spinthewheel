# 03: ticking 与结束音

**What to build:** 在指针越过扇区时播放短促 ticking 声、旋转停止时播放结束音，全部用 Web Audio 合成、零外部音频资源；统一受现有静音开关控制，并在组件生命周期结束时释放 `AudioContext`。基于引擎的 `onCurrentIndexChange` 与既有结果订阅，不新增依赖。

**Blocked by:** 02 可配置旋转行为与快捷旋转

**Status:** resolved

**Spec:** [转盘体验与能力优化 Spec](../spec.md)；决策依据 `docs/research/2026-12-24-competitor-wheel-implementation.md`

- [x] 旋转过程中指针越过扇区触发 ticking 音，停止时播放与当前单蜂鸣可区分的结束音。
- [x] 静音开关同时抑制 ticking 与结束音，且保持 `aria-pressed` 与稳定可访问名称不变。
- [x] 音频全部 Web Audio 合成，零外部音频请求、无新增依赖；组件卸载或页面离开时释放 `AudioContext`。
- [x] 静音状态与既有 localStorage 保存/恢复行为一致；无障碍、对比度与现有测试不回退。
- [x] Playwright 页面级断言音频触发受静音门控且无外部请求；不超过浏览器自动播放策略导致报错。

## Comments

通过引擎薄封装暴露 `onCurrentIndexChange`（仅在旋转期间转发），`Wheel.astro` 用 Web Audio 合成 20ms 短促 tick（1100Hz 三角波）与两音上行结束音（523.25Hz → 783.99Hz），统一受静音门控；在用户手势中初始化/恢复 `AudioContext`，并在 `pagehide` 时 `close()` 释放。Playwright 页面级测试通过 `addInitScript` 观察浏览器 Web Audio API，断言 tick/结束音区分、静音门控与 localStorage 恢复、页面离开释放及零外部请求。合并 `cindy/wheel-experience-optimization` 后 typecheck、Vitest（36）、check:licenses、build 与 Playwright（112）全部通过。
