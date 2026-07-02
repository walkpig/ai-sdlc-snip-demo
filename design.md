# Snip Design System

Inspired by the dark, hero-centred aesthetic of lovable.dev: near-black page,
warm coral/pink/orange glow behind the hero, one bold headline, a pill-rounded
chat-style input as the absolute centrepiece, rounded cards below, generous
whitespace.

---

## Color Tokens

| Token | Value | Usage |
|-------|-------|-------|
| `--bg` | `#0b0b0f` | Page background |
| `--surface` | `#141420` | Cards, input backgrounds |
| `--surface-2` | `#1c1c2e` | Hover states, nested surfaces |
| `--text` | `#f1f1f3` | Primary body text |
| `--muted` | `#6e6e90` | Secondary / placeholder / meta text |
| `--border` | `rgba(255,255,255,0.08)` | Subtle outlines |
| `--border-focus` | `rgba(255,255,255,0.20)` | Focus ring base |
| `--accent-1` | `#ff6b6b` | Coral — gradient start |
| `--accent-2` | `#e040a0` | Pink/magenta — gradient mid & links |
| `--accent-3` | `#ff9a56` | Warm orange — gradient end |
| `--accent-gradient` | `linear-gradient(135deg, #ff6b6b 0%, #e040a0 50%, #ff9a56 100%)` | Buttons, headline clip, glows |
| `--success` | `#34d399` | Short-link result card |
| `--danger` | `#f87171` | Inline error messages |

---

## Background Glow

Applied to `body` — produces the coral/pink bloom at the top of the page:

```css
background:
  radial-gradient(ellipse 90% 60% at 50% -5%,
    rgba(255, 80, 120, 0.22) 0%,
    transparent 65%),
  #0b0b0f;
```

---

## Typography

Font stack: `'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`

| Role | Size | Weight | Letter-spacing |
|------|------|--------|----------------|
| Hero headline (`h1`) | `3.25rem` | `800` | `-0.04em` |
| Sub-headline / tagline | `1.125rem` | `400` | `0` |
| Body / table cells | `0.875rem` | `400` | `0` |
| Table headers / labels | `0.6875rem` | `600` | `0.07em` (uppercase) |

---

## Spacing

| Use | Value |
|-----|-------|
| Vertical rhythm unit | `1rem` (16 px) |
| Hero top padding | `6rem` |
| Hero bottom padding | `3rem` |
| Card / section gap | `2–3rem` |
| Input internal padding | `0.375rem 0.375rem 0.375rem 1.5rem` |
| Card padding | `0.875rem 1.25rem` (per cell) |

---

## Border Radii

| Use | Value |
|-----|-------|
| Pill input, primary button | `9999px` |
| Cards, table wrapper | `16px` |
| Small tags / badges | `6px` |

---

## Shadows & Glows

| Name | Value |
|------|-------|
| Card shadow | `0 1px 3px rgba(0,0,0,.5), 0 8px 32px rgba(0,0,0,.25)` |
| Input default | `none` (border only) |
| Input focus | `0 0 0 3px rgba(224,64,160,.18), 0 8px 32px rgba(0,0,0,.4)` |
| Button idle | `0 4px 20px rgba(224,64,160,.30)` |
| Button hover | `0 4px 28px rgba(224,64,160,.45)` |
| Result card glow | `0 0 0 1px rgba(52,211,153,.10), 0 8px 24px rgba(0,0,0,.30)` |

---

## Snip Element → Design Role

| Snip element | Design role |
|---|---|
| `<h1>Snip</h1>` | Hero headline — centred, gradient text-clip on `--accent-gradient` |
| `.tagline` | Hero subline — centred, `--muted` colour |
| `.shorten-form` (`.input-pill-wrap`) | Chat-style pill input — the sole centerpiece of the hero |
| `.error` | Inline error below input — `--danger`, no card, centred |
| `.result-card` | Success notice — rounded card, `--success` border/glow, inline label + link |
| `<table>` inside `.card` (`.links-section`) | All links — surface card, uppercase `--muted` headers, hover rows |
