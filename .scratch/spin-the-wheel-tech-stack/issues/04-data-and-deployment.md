# 数据与部署

Type: grilling
Status: resolved

## Question

MVP 如何组合本地数据、分享、部署与分析？

## Answer

localStorage 保存名单/配置，URL 分享配置，部署到 Cloudflare Pages；不引入数据库、账号与支付。分析用 GA4 直接 gtag，不上 GTM。

理由：边际成本近零，避免过早处理学生数据合规；GA4 已足够，GTM 只在需要非技术人员改标签时才值得引入。
