# 页面结构

Type: grilling
Status: resolved

## Question

每个工具建独立静态页并共享引擎，还是用单页 + query 参数切换工具？

## Answer

每个工具一个独立静态路由（首页、`/name-wheel`、`/yes-or-no-wheel`、`/number-wheel` 等），共享同一引擎；预设数据放 JSON / Content Collections。

理由：spinthewheel.io 已用 197 个英文 URL 与多语言目录验证该打法；SPA + query 参数会让新站失去独立可抓取页面。
