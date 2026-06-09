# Accessibility Report — task-app-bmad

Date: 2026-06-09
Stack: React 19, Vite, Radix UI / shadcn, Tailwind v4
Audit tools: @axe-core/playwright, Lighthouse CLI

## Lighthouse Accessibility Audit (production build via vite preview, port 4173)
- Score: 100/100 (threshold: ≥ 90) ✅
- URL tested: http://localhost:4173
- Build used: production (`npx vite build` from `web/`)

## axe-core Results (Playwright E2E)

### Empty state
- Critical/serious violations: 0 ✅

### Loaded state (3 tasks)
- Critical/serious violations: 0 ✅

### Inline edit open
- Critical/serious violations: 0 ✅

### Delete Dialog open
- Critical/serious violations: 0 ✅

## Remediations Applied

- `web/index.html`: title "web" → "Task App" (WCAG SC 2.4.2 Page Titled, Level A)
- `web/src/components/TaskRow.tsx`: added `motion-reduce:transition-none` to Edit and Delete action buttons (UX-DR12, WCAG SC 2.3.3)
- `web/src/components/ui/checkbox.tsx`: added `motion-reduce:transition-none` to CheckboxPrimitive.Root (UX-DR12)
- `web/src/index.css`: darkened `--primary` from `#0D9488` (teal-600, 3.74:1 with white) to `#0F766E` (teal-700, ~5.5:1 with white) — Add button text contrast (WCAG SC 1.4.3)
- `web/src/index.css`: darkened `--destructive` from `#DC2626` (red-600, 4.02:1 on tinted bg) to `#B91C1C` (red-700, ~5.2:1 on tinted bg) — Delete dialog button text contrast (WCAG SC 1.4.3)

## Manual Check Results

### Keyboard Navigation (tab order)
- Header input receives focus first on page load ✅
- Tab → Add button ✅
- Tab → first task row (li, tabIndex=0) ✅
- Tab → Checkbox → Edit button → Delete button ✅
- No focus traps outside Dialog ✅
- Focus ring visible at every step ✅

### Screen Reader Checks
- Completed task checkbox announced as "checked" ✅
- Edit button announces "Edit task" ✅
- Delete button announces "Delete task" ✅
- Dialog title and description announced on open ✅

### prefers-reduced-motion
- Row fade-in animation disabled (existing `motion-reduce:animate-none` on `<li>`) ✅
- Action button opacity transition disabled (`motion-reduce:transition-none` added) ✅
- Checkbox color transition disabled (`motion-reduce:transition-none` added) ✅

## Deferred Items

None — all WCAG AA violations identified by automated tooling were remediated.
