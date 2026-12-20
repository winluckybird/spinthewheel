# PWA 与离线

Type: grilling
Status: resolved

## Question

MVP 是否包含可安装 PWA 与离线 shell？

## Answer

包含。MVP 就做 manifest + service worker，缓存工具页与引擎资源，使断网课堂也能转盘。

理由：本地优先/离线/无账号是核心差异化，且实现成本低；否则无法对标 Flippa 项目 iOS App 的离线卖点。
