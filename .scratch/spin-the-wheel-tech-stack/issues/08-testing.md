# 测试与质量基线

Type: grilling
Status: resolved

## Question

是否设置 TypeScript strict + Vitest + Playwright 冒烟测试？

## Answer

设置基线：TypeScript strict；Vitest 覆盖转盘薄封装、随机与权重逻辑；Playwright 覆盖核心工具页流程冒烟。

理由：这些逻辑是核心且易错，静态站没有后端兜底，单测与冒烟是低成本保险。
