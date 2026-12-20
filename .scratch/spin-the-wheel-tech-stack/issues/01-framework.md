# 框架与渲染

Type: grilling
Status: resolved

## Question

采用 Astro 静态站（Content Collections）+ TypeScript + Tailwind CSS，还是照抄竞品的 Vue 3 + Quasar SPA？

## Answer

采用 Astro 静态站 + TypeScript + Tailwind CSS。每个工具页输出静态 HTML，首屏即内容；转盘等交互用 island 或原生 TS，不引入 SPA 运行时。

理由：新站需要从零获取 SEO 流量，静态输出更利于抓取且无常驻运行时成本。wheelofnames.com 的 Vue 3 + Quasar SPA 是它已有品牌流量后的规模选择，不是起步阶段的必要条件。
