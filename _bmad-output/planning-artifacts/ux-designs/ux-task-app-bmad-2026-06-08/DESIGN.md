---
title: Todo App — Visual Identity (DESIGN.md)
status: draft
created: 2026-06-08
updated: 2026-06-08
ui_system: shadcn/ui (Tailwind CSS)
sources:
  - ../../prds/prd-task-app-bmad-2026-06-08/prd.md
  - ../../prds/prd-task-app-bmad-2026-06-08/addendum.md
colors:
  light:
    background: "#F8FAFA"      # near-white, faint teal tint
    foreground: "#134E4A"      # deep teal — body + headings
    card: "#FFFFFF"
    muted: "#F0FDFA"           # subtle teal-tinted surface
    mutedForeground: "#475569" # slate-600, AA-compliant secondary text
    primary: "#0D9488"         # teal-600 — primary actions, focus
    primaryForeground: "#FFFFFF"
    accent: "#F97316"          # orange-500 — reserved, sparing emphasis
    accentForeground: "#FFFFFF"
    destructive: "#DC2626"     # red-600 — delete
    border: "#E2E8F0"          # slate-200
    ring: "#0D9488"            # focus ring = primary
    success: "#0D9488"         # completion reuses teal (no new hue)
  dark:                        # [ASSUMPTION] optional; light-mode-first
    background: "#0B1413"
    foreground: "#E6F4F1"
    card: "#111F1D"
    muted: "#16302C"
    mutedForeground: "#94A3B8"
    primary: "#14B8A6"
    primaryForeground: "#04201C"
    accent: "#F97316"
    destructive: "#F87171"
    border: "#1F3A35"
    ring: "#14B8A6"
typography:
  fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
  scale:
    h1: "1.5rem / 600"     # 24px page title
    body: "1rem / 400"     # 16px (mobile-min)
    small: "0.875rem / 400"
    label: "0.875rem / 500"
  lineHeight: "1.5"
rounded:
  base: "0.5rem"           # shadcn --radius default
  sm: "0.375rem"
  full: "9999px"           # checkbox / avatar
spacing:
  base: "4px"              # 4px grid (Tailwind default)
  container: "max-w-xl"    # ~576px single-column task list
  gutter: "1rem"
components:
  - Button
  - Input
  - Form / FormField
  - Checkbox
  - Card
  - Dialog (delete confirmation)
  - Skeleton (loading)
  - Sonner / Toast (errors)
---

# Todo App — Visual Identity

## Brand & Style

Calm, focused, utilitarian. The product gets out of the way: a single clear column of tasks, generous whitespace, and quiet confidence. The aesthetic is **Micro-interactions** — small, tactile feedback (a checkbox that settles, a row that fades on delete) rewards the user without ever demanding attention. Nothing decorative; every pixel serves the task. Light-mode-first.

Built on **shadcn/ui** (Radix + Tailwind). Tokens below map to shadcn's CSS variables — the app extends shadcn's New York base with the teal palette rather than redefining components.

## Colors

Teal is the single brand hue — it carries focus, primary actions, and the "completed" state, so the interface never feels noisy. Orange is an **accent held in reserve** (not used in v1's core flow; available for a future highlight). Destructive red is scoped strictly to delete.

| Role | Light | Use |
|------|-------|-----|
| Background | `#F8FAFA` | App canvas |
| Foreground | `#134E4A` | Body + titles (contrast ≥ 7:1 on bg) |
| Card | `#FFFFFF` | Task list surface |
| Primary | `#0D9488` | Add button, focus ring, completed accent |
| Muted fg | `#475569` | Timestamps, secondary text (AA) |
| Destructive | `#DC2626` | Delete action |
| Border | `#E2E8F0` | Row dividers, input borders |

Color is never the *only* signal (see EXPERIENCE.md → Accessibility Floor): completed tasks combine a teal check, a strikethrough, and dimmed text.

## Typography

**Inter** for everything — Swiss, neutral, legible at small sizes. Loaded with `font-display: swap` and a system fallback to avoid layout shift. Body text is **16px minimum** (mobile readability). Line-height 1.5; task descriptions wrap rather than truncate.

## Layout & Spacing

4px spacing grid. The app is a single centered column, `max-w-xl` (~576px), with comfortable gutters that collapse to `1rem` on mobile. One screen, no navigation chrome — header (title + add input) over a scrollable task list.

## Elevation & Depth

Mostly flat. The task list sits on a subtle card (`#FFFFFF` on `#F8FAFA`) with a 1px border — depth from contrast, not heavy shadows. The only real elevation is the delete-confirmation **Dialog** (shadcn default overlay + shadow).

## Shapes

Soft, not pill-y. `--radius: 0.5rem` (shadcn default) on inputs, buttons, cards; checkboxes are `rounded-sm`. No sharp corners, no fully-round buttons.

## Components

shadcn/ui set, light theming only:
- **Button** — primary (teal) for Add; ghost/icon for row actions.
- **Input** + **Form/FormField** — the add-task field and inline edit, wrapped per shadcn form pattern for labeling + validation.
- **Checkbox** — completion toggle.
- **Card** — task list container.
- **Dialog** — delete confirmation.
- **Skeleton** — list loading (>300ms).
- **Sonner (toast)** — transient error feedback.

## Do's and Don'ts

- ✅ Use Lucide SVG icons (check, pencil, trash) — never emoji.
- ✅ Smooth transitions 150–300ms; honor `prefers-reduced-motion`.
- ✅ `cursor-pointer` and visible focus ring on every interactive element.
- ❌ Don't introduce a second brand hue in v1 — teal carries the system.
- ❌ Don't use red for anything but delete.
- ❌ Don't hide completed tasks or move them off-screen — dim, don't disappear.
