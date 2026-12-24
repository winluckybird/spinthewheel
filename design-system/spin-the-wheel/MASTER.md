# Design System Master File — Spin the Wheel

> **LOGIC:** When building a specific page, first check `design-system/spin-the-wheel/pages/[page-name].md`.
> If that file exists, its rules override this Master file. Otherwise, follow the rules below.

---

**Project:** Spin the Wheel
**Generated:** 2026-12-24 (ui-ux-pro-max), aligned to locked UI-redesign decisions
**Token files:** `tokens.json` (source of truth), `tokens.css` (`:root` light + `[data-theme="dark"]` dark)
**Alignment:** base candidate from `ui-ux-pro-max` (`--design-system`), adjusted to respect the locked decisions in `.scratch/ui-redesign/map.md`.

---

## Global Rules

### Style: Restrained Playful (克制俏皮)

Minimalism 的清晰结构为底，融入圆角（8–16px）、柔和阴影与暖色点缀；让转盘成为首屏视觉主角，不堆 3D 玩具效果、不使用 Claymorphism 的粗描边与双阴影。明暗两态都可靠，纯 CSS 过渡，无图标、不新增 SVG、不引 GSAP，遵循 `prefers-reduced-motion`。

### Color Palette

Playful orange + trust blue，暖白底。取值与对比度核算见 `tokens.json` / `tokens.css`。

| Role | Light | Dark | Usage |
|------|-------|------|-------|
| Primary | `#F97316` | `#FB923C` | 品牌点缀、强调 |
| On Primary | `#0F172A` | `#0B1220` | 主色上的文字 |
| Accent / CTA | `#2563EB` | `#2563EB` | 主操作按钮（Spin 等） |
| On Accent | `#FFFFFF` | `#FFFFFF` | CTA 文字 |
| Background | `#FFF7ED` | `#0B1220` | 页面背景 |
| Foreground | `#9A3412` | `#F8FAFC` | 正文 |
| Card | `#FFFFFF` | `#162032` | 卡片/容器 |
| Card Foreground | `#9A3412` | `#F1F5F9` | 卡片文字 |
| Muted Foreground | `#475569` | `#CBD5E1` | 辅助文字 |
| Border | `#FED7AA` | `#334155` | 边框 |
| Ring | `#1D4ED8` | `#60A5FA` | 焦点环 |

**WCAG 对比度核算（均 ≥4.5:1）**：浅色 foreground/background 6.88:1、on-primary 6.37:1、on-accent 5.17:1、muted-foreground/background 7.14:1、card-foreground/card 7.31:1；暗色 foreground/background 17.89:1、on-primary 8.27:1、on-accent 5.17:1、muted-foreground/background 12.61:1、card-foreground/card 14.90:1。

**转盘扇区配色（4 色，见 `tokens.json` 的 `wheel` 段与「转盘扇区配色与对比度决策」）**：
- 浅色 `#FFEDD5 / #DBEAFE / #FEF3C7 / #DCFCE7` + 统一标签 `#0F172A`：15.58 / 14.63 / 16.03 / 16.26（最小 14.63:1）
- 深色 `#7C2D12 / #1E3A8A / #14532D / #581C87` + 统一标签 `#F8FAFC`：8.96 / 9.90 / 8.71 / 10.39（最小 8.71:1）
- 由引擎级 WCAG 纯函数 `contrastRatio` 在 Vitest 断言所有扇区标签 ≥4.5:1。

### Typography

- **Self-hosted Inter** variable font (`--font-heading` / `--font-body` = `Inter, system-ui, sans-serif`).
- Source: `D:/Fonts/Inter/Inter-Variable.woff2` (OFL license), served locally from the repo — **zero external font requests**, no Google Fonts `@import`.
- Base 16px, line-height 1.5; `@font-face` placement and subsetting decided in「Token 落地映射与验收口径决策」.

### Spacing / Radius / Shadow

Use `--space-xs` (4px) through `--space-3xl` (64px), `--radius-sm` (8px) through `--radius-xl` (24px), `--shadow-sm` / `--shadow-md` / `--shadow-lg` from `tokens.css`.

---

## Component Specs (visual direction only)

These are token-driven directions; exact mappings are decided in「共享组件视觉与交互规范决策」and「Token 落地映射与验收口径决策」.

- **Buttons**: CTA uses `--color-accent` / `--color-on-accent`; secondary uses `--color-card` with `--color-border`; min-height 44px, `--radius-md`, 150–300ms CSS hover/press transition; `cursor: pointer`.
- **Cards**: `--color-card` / `--color-card-foreground`, `--radius-lg`, `--shadow-sm`→`--shadow-md` on hover (no layout-shifting scale).
- **Inputs**: `--color-card` background, `--color-border` border, `--radius-md`, 16px font; focus via `--color-ring` 3px outline (never remove focus ring).
- **Display / consent / links**: warm surfaces, high-contrast text, same radius and spacing scale; consent bar stays non-blocking and out of first-screen focus order.

---

## Style Guidelines

- **Layout pattern**: tool-first — wheel and primary action above the fold, supporting copy (intro / use cases / FAQ) below; no scroll-triggered storytelling or chapter narrative (the generated `Scroll-Triggered Storytelling` pattern is not applicable to a utility tool).
- **Motion**: pure CSS transitions 150–300ms ease-out; `prefers-reduced-motion` disables non-essential transitions; no GSAP.
- **Icons**: none — no emoji, no SVG icon set, no external icon script.

---

## Anti-Patterns (Do NOT Use)

- External fonts, icons, or scripts (violates zero-external-request privacy constraint).
- Claymorphism 3D chunky borders / double shadows; generic unstyled defaults.
- Emoji as icons; layout-shifting hover transforms; instant 0ms state changes; invisible focus states.
- Text contrast below 4.5:1 in either theme.

---

## Pre-Delivery Checklist

- [ ] Light & dark themes both meet 4.5:1 text contrast
- [ ] `:focus-visible` ring present, 44px touch targets, 8px+ spacing
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive at 375 / 768 / 1024 / 1440px, no horizontal scroll
- [ ] Zero external requests (no Google Fonts / icon scripts)
- [ ] Static SEO content and semantics unchanged
- [ ] No new runtime dependencies; license check passes (Inter OFL)

---

## Alignment Notes (ui-ux-pro-max → locked decisions)

| Generated default | Locked decision | Resolution |
|---|---|---|
| Claymorphism style | 克制俏皮 (Minimalism + rounded/warm accent) | Adopted Minimalism structure + restrained rounding/shadow |
| Fredoka / Nunito via Google Fonts | Self-hosted Inter, zero external requests | Replaced with `Inter, system-ui, sans-serif` |
| Light-only tokens | Light + dark themes | Added full dark token set |
| SVG icons (Heroicons/Lucide) in rules | Pure CSS, no icons | Removed icon requirement |
| Scroll-Triggered Storytelling pattern | Tool-first layout | Marked not applicable |

Full decision rationale: `.scratch/ui-redesign/map.md` and `.scratch/ui-redesign/spec.md`.
