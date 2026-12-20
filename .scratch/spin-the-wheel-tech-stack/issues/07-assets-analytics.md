# 音效与图标

Type: grilling
Status: resolved

## Question

是否照竞品引入 Howler.js / Font Awesome / GTM？

## Answer

音效先用 Web Audio API 写短促的“咔嗒/揭晓”音；图标用内联 SVG 或 Lucide。不引入 Howler.js、Font Awesome，也不上 GTM；GA4 直接 gtag。

理由：避免额外依赖与外部字体脚本请求，符合隐私定位；这些库不是产品差异化所在。
