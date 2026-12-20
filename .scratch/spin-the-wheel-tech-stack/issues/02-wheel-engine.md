# 转盘引擎

Type: grilling
Status: resolved

## Question

复用 MIT 许可的 CrazyTim/spin-wheel，还是完全自研 Canvas/SVG 转盘？

## Answer

复用 MIT `spin-wheel`，在项目内做一层薄封装以统一 API 与主题配置。

理由：该库覆盖拖拽/惯性/权重/图片/回调，npm 月下载约 1.9 万，是自研成本的低成本替代；自研不构成竞争壁垒。
