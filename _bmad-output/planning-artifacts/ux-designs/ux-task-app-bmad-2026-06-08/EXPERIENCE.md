---
title: Todo App — Experience (EXPERIENCE.md)
status: draft
created: 2026-06-08
updated: 2026-06-08
ui_system: shadcn/ui (Tailwind CSS)
design_ref: ./DESIGN.md
sources:
  - ../../prds/prd-task-app-bmad-2026-06-08/prd.md
  - ../../prds/prd-task-app-bmad-2026-06-08/addendum.md
---

# Todo App — Experience

Behavioral contract. Visual identity lives in [DESIGN.md](./DESIGN.md); tokens are referenced by name as `{path.to.token}`. Both spines win on conflict with any mock or import.

## Foundation

- **Form factor:** responsive web app (single codebase), desktop + mobile. Single screen, no routing.
- **UI system:** shadcn/ui (Radix primitives + Tailwind). Behavior inherits Radix/shadcn defaults; this doc specifies only the delta.
- **Mental model:** one list, always visible, direct manipulation. No modes, no onboarding (PRD: usable without guidance).

## Information Architecture

A single surface:

```
Todo (screen)
├── Header        — page title + Add-task input
└── Task List     — rows of tasks (active + completed, dimmed)
    └── Task Row   — checkbox · description · edit · delete
```

Every PRD need maps here: add → header input; view → list; complete/reopen → row checkbox; edit → row inline edit; delete → row delete. IA closes — no orphan needs, no orphan surfaces.

**List order:** active tasks above completed; within each group, newest-first. `[ASSUMPTION]` — resolves the PRD open question on ordering.

## Voice and Tone

Plain, warm, brief. Microcopy never lectures.
- Add placeholder: *"Add a task…"*
- Empty state: *"Nothing here yet. Add your first task above."*
- Delete confirm: *"Delete this task? This can't be undone."*
- Error toast: *"Couldn't save — check your connection and try again."*
(Brand voice/personality: see {Brand & Style} in DESIGN.md.)

## Component Patterns (behavioral)

Visual specs live in DESIGN.md → Components. Behavior here.

- **Add input** ({components} → Input + Form). Enter or the Add button commits. Whitespace-only is rejected (validate on blur/submit, inline message). Field clears and refocuses on success for rapid entry.
- **Task row.** Checkbox toggles completion ({colors.light.primary} check). Description is the click target for **inline edit**. Edit + delete icon buttons (Lucide) appear on hover (desktop) and are always visible (touch).
- **Inline edit.** Clicking the description swaps it for an input seeded with current text. Enter or blur saves; Esc cancels and restores. Empty save is rejected (reverts to prior text). `[ASSUMPTION]` inline, not a dialog (per PRD FR4).
- **Delete** ({components} → Dialog). Opens a confirmation Dialog; confirm removes the row, cancel dismisses. Destructive button uses {colors.light.destructive}.

## State Patterns

- **Empty** — friendly prompt pointing at the add input (Voice and Tone). Never a blank screen.
- **Loading** — Skeleton rows (>300ms) using `animate-pulse`; reserve row height to prevent layout shift.
- **Saving (optimistic)** — UI updates immediately on add/toggle/edit/delete; reconcile with the API in the background. On failure, roll back the change and surface an error toast.
- **Error** — Sonner toast with retry guidance; the offending item returns to its prior state. Never lose the user's typed text.
- **Per-action busy** — buttons disable + show a spinner during in-flight async to prevent double submission.

## Interaction Primitives

- **Optimistic updates** are the default — actions feel instant (PRD NFR1), the network is invisible when it works.
- **Keyboard:** Enter commits add/edit; Esc cancels edit; Space toggles a focused checkbox; Tab order follows visual order.
- **Motion:** 150–300ms transitions on hover, check, and row removal (fade/collapse). Strictly disabled under `prefers-reduced-motion`.
- **Touch:** all targets ≥ 44×44px; row actions tap-activated (no hover dependency).

## Accessibility Floor

- Contrast ≥ 4.5:1 for text (DESIGN.md palette is built to clear this; foreground/bg ≥ 7:1).
- Completion is **multi-signal**: teal check + strikethrough + dimmed text — never color alone.
- Visible focus ring ({colors.light.ring}) on every interactive element; icon-only buttons carry `aria-label` ("Edit task", "Delete task").
- The add field and inline edit use real `<label>` (shadcn FormLabel), visually hidden where the placeholder suffices.
- Checkbox exposes checked state to assistive tech (Radix handles this).

## Key Flows

**KF-1 — Capture and clear (Alex, freelancer, phone between meetings).**
Alex opens the app; the list loads (skeleton flashes, then content). Alex taps the add field, types "Email the accountant," hits Enter — **the task snaps to the top of the active group instantly** (climax), field clears and stays focused, so the next task is one tap away. Later on a laptop, Alex checks off two finished tasks: each settles with a teal check, strikes through, and dims below the active ones — done, but not gone. Spotting a typo, Alex clicks a task's text, fixes it inline, presses Enter. At day's end Alex deletes stale tasks; a quick confirm Dialog guards against fat-finger loss. Next morning, everything is exactly as left.

**KF-2 — Offline hiccup.** Alex toggles a task while the connection drops. The check appears instantly (optimistic), the save fails, the check quietly reverts, and a toast says *"Couldn't save — check your connection and try again."* No data lost, no frozen UI.

## Responsive & Platform

- **Mobile (<640px):** full-width column, `1rem` gutters, row actions always visible (no hover), 16px+ text.
- **Desktop (≥640px):** centered {spacing.container} column; row actions reveal on hover for a cleaner resting state.
- Single breakpoint is sufficient for v1; verify at 375 / 768 / 1024 / 1440px.
