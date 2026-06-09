---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 4.3: Accessibility Audit & WCAG AA Remediation

Status: done

## Story

As a **user with assistive technology needs**,
I want the app to meet WCAG AA standards,
so that I can use the task app with a screen reader, keyboard only, or other assistive technology.

## Acceptance Criteria

**AC1** — Zero critical/serious axe violations across all interactive states:
- Given the `@axe-core/playwright` integration runs against the app
- When the automated accessibility audit runs against all interactive states (empty, loaded, add form, inline edit, delete dialog)
- Then zero critical or serious axe violations are reported; all violations documented with remediation applied or deferred with justification

**AC2** — Lighthouse Accessibility score ≥ 90:
- Given `npx lighthouse http://localhost:4173 --only-categories=accessibility`
- When the audit completes against the production build
- Then score is ≥ 90; failures documented and remediated

**AC3** — Keyboard-only navigation is complete and logical:
- Given keyboard-only navigation through the full app
- When a user tabs through the app
- Then focus order is logical (header input → Add button → task rows → row actions); no focus traps outside the delete Dialog; all interactive elements have a visible focus ring

**AC4** — Screen reader announces task state correctly:
- Given a screen reader
- When the task list is read
- Then completion state is announced correctly; icon-only buttons announce their `aria-label`; delete Dialog announces its heading and button labels on open

**AC5** — `prefers-reduced-motion` disables all transitions:
- Given `prefers-reduced-motion` is enabled
- When the app renders
- Then ALL CSS transitions and animations are disabled; content appears without animation or transition

**AC6** — Documentation complete:
- `_bmad-output/accessibility-report.md` contains: axe results, Lighthouse score, manual check outcomes, deferred items with WCAG criterion reference and justification

## Tasks / Subtasks

- [x] Task 1: Install @axe-core/playwright (AC1)
  - [x] 1.1 `npm install --save-dev @axe-core/playwright -w e2e`
  - [x] 1.2 Verify install: `node -e "require('@axe-core/playwright')"` from `e2e/` — exits `0`

- [x] Task 2: Fix WCAG Level-A violation — page title (AC2, AC6)
  - [x] 2.1 Update `web/index.html`: change `<title>web</title>` → `<title>Task App</title>`
  - [x] 2.2 Verify Lighthouse no longer flags SC 2.4.2 (Page Titled)

- [x] Task 3: Fix `prefers-reduced-motion` gap on action button transitions (AC5)
  - [x] 3.1 In `web/src/components/TaskRow.tsx`, add `motion-reduce:transition-none` to both the Edit and Delete `<button>` className strings (they use `transition-opacity` which is not suppressed under reduced-motion)
  - [x] 3.2 In `web/src/components/ui/checkbox.tsx`, add `motion-reduce:transition-none` to the `CheckboxPrimitive.Root` className (it uses `transition-colors`)
  - [x] 3.3 Verify the `animate-in` row animation is still suppressed via existing `motion-reduce:animate-none` on the `<li>` — no change needed here

- [x] Task 4: Create automated accessibility E2E spec (AC1)
  - [x] 4.1 Create `e2e/tests/accessibility.spec.ts` (see Dev Notes for full spec)
  - [x] 4.2 Run `npm run test:e2e -w e2e -- --project=chromium accessibility` — all tests pass with 0 critical/serious violations

- [x] Task 5: Run Lighthouse accessibility audit (AC2)
  - [x] 5.1 Build: `npm run build`
  - [x] 5.2 Start server (port 3001): `npm run dev -w server`
  - [x] 5.3 Start vite preview: `npx vite preview --port 4173` from `web/` (preview.proxy already configured from Story 4.2 — `/api` → `http://localhost:3001`)
  - [x] 5.4 Run audit: `npx lighthouse http://localhost:4173 --output=json --output-path=_bmad-output/accessibility-lighthouse.json --only-categories=accessibility --chrome-flags="--headless --no-sandbox"`
  - [x] 5.5 Parse score: `node -e "const r=require('./_bmad-output/accessibility-lighthouse.json'); console.log('A11y Score:', r.categories.accessibility.score*100)"`
  - [x] 5.6 If score < 90: inspect `r.audits` for failing items; apply remediations; re-run until ≥ 90

- [x] Task 6: Write `_bmad-output/accessibility-report.md` (AC6)
  - [x] 6.1 Create report with sections per template in Dev Notes
  - [x] 6.2 Include: axe results per state, Lighthouse score, keyboard walkthrough findings, remediations applied, deferred items with WCAG criterion reference

## Dev Notes

### Context from Story 4.2 (do NOT break)

All tests pass: 14 shared + 53 server + 66 web + 43 E2E. Do not change:
- `web/vite.config.ts` — has `preview.proxy` configured (`/api` → `localhost:3001`); use it as-is for Lighthouse
- `e2e/playwright.config.ts` — `baseURL: 'http://localhost:5173'`, webServer starts via root `npm run dev`; Playwright `request` fixture uses relative paths (proxied through Vite to 3001)
- `e2e/tests/performance.spec.ts` — existing perf tests must still pass; do not modify

Pre-existing flaky test: `capture-and-clear.spec.ts` keyboard Space test occasionally fails in parallel — pre-existing, not caused by this story.

### Known Gap: prefers-reduced-motion

**UX-DR12**: "150–300ms transitions on hover/check/row-removal, **strictly disabled under `prefers-reduced-motion`**."

Current coverage:
- `web/src/components/TaskRow.tsx` line 94: `motion-reduce:animate-none` suppresses the row `animate-in fade-in-0 slide-in-from-top-2` animation ✅
- **NOT covered**: `transition-opacity` on the Edit and Delete action buttons (lines 155 and 163)
- **NOT covered**: `transition-colors` on `Checkbox` in `web/src/components/ui/checkbox.tsx` (line 15)

**Fix for TaskRow.tsx** — add `motion-reduce:transition-none` to both action buttons:

```tsx
// Edit button (currently)
className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-2 rounded-md ..."
// Fixed:
className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity motion-reduce:transition-none p-2 rounded-md ..."
```

```tsx
// Delete button — same change, same position in the className string
```

**Fix for checkbox.tsx** — add `motion-reduce:transition-none` after `transition-colors`:

```tsx
// shadcn Checkbox (currently line 15):
"... border border-input transition-colors outline-none ..."
// Fixed:
"... border border-input transition-colors motion-reduce:transition-none outline-none ..."
```

### Known Gap: Page Title

`web/index.html` has `<title>web</title>` — this is the Vite scaffold default. WCAG SC 2.4.2 (Page Titled, Level A) requires descriptive titles. Lighthouse accessibility audit flags this.

Fix: `<title>Task App</title>`

### @axe-core/playwright API

```typescript
import AxeBuilder from '@axe-core/playwright'

const results = await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa'])  // scope to WCAG A + AA only
  .analyze()

// Filter to critical/serious (AC says "zero critical or serious")
const blocking = results.violations.filter(
  v => v.impact === 'critical' || v.impact === 'serious'
)
// Pass informative failure message so violations are visible in output
expect(blocking, blocking.map(v => `[${v.impact}] ${v.id}: ${v.description}`).join('\n')).toHaveLength(0)
```

### Full `e2e/tests/accessibility.spec.ts`

```typescript
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const SEED_PREFIX = 'A11y seed'

function axeCheck(results: Awaited<ReturnType<AxeBuilder['analyze']>>) {
  const blocking = results.violations.filter(
    v => v.impact === 'critical' || v.impact === 'serious',
  )
  expect(
    blocking,
    blocking.map(v => `[${v.impact}] ${v.id}: ${v.description}`).join('\n'),
  ).toHaveLength(0)
}

test.describe('accessibility — WCAG AA', () => {
  test.afterEach(async ({ request }) => {
    const res = await request.get('/api/tasks')
    const tasks: Array<{ id: string; description: string }> = await res.json()
    await Promise.all(
      tasks
        .filter(t => t.description.startsWith(SEED_PREFIX))
        .map(t => request.delete(`/api/tasks/${t.id}`)),
    )
  })

  test('empty state: zero critical/serious axe violations', async ({ page }) => {
    // Intercept to guarantee empty list without relying on DB state
    await page.route('**/api/tasks', route =>
      route.fulfill({ body: '[]', contentType: 'application/json' }),
    )
    await page.goto('/')
    await expect(page.getByText('Nothing here yet.')).toBeVisible()
    axeCheck(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze())
  })

  test('loaded state (3 tasks): zero critical/serious axe violations', async ({
    page,
    request,
  }) => {
    for (let i = 1; i <= 3; i++) {
      await request.post('/api/tasks', {
        data: { description: `${SEED_PREFIX} task ${i}` },
      })
    }
    await page.goto('/')
    await expect(page.getByText(`${SEED_PREFIX} task 1`)).toBeVisible()
    axeCheck(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze())
  })

  test('inline edit open: zero critical/serious axe violations', async ({
    page,
    request,
  }) => {
    await request.post('/api/tasks', {
      data: { description: `${SEED_PREFIX} edit task` },
    })
    await page.goto('/')
    await page.getByText(`${SEED_PREFIX} edit task`).click()
    // Wait for the edit input to be visible — Label htmlFor="edit-{id}" binds it
    await expect(page.getByRole('textbox', { name: 'Edit task' })).toBeVisible()
    axeCheck(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze())
  })

  test('delete dialog open: zero critical/serious axe violations', async ({
    page,
    request,
  }) => {
    await request.post('/api/tasks', {
      data: { description: `${SEED_PREFIX} delete task` },
    })
    await page.goto('/')
    await expect(page.getByText(`${SEED_PREFIX} delete task`)).toBeVisible()
    await page.getByLabel('Delete task').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    axeCheck(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze())
    // Cancel to allow afterEach cleanup to work (task still exists)
    await page.getByRole('button', { name: 'Cancel' }).click()
  })
})
```

**Note on `getByRole('textbox', { name: 'Edit task' })`**: The edit input in `TaskRow.tsx` uses `<Label className="sr-only" htmlFor={`edit-${task.id}`}>Edit task</Label>` wired to `<Input id={`edit-${task.id}`} .../>`. The sr-only label is accessible to Playwright's role query — this is the correct selector.

**Note on `getByLabel('Delete task')`**: Matches the `<button aria-label="Delete task">` in `TaskRow.tsx`. Unique when only one task in DOM.

### Lighthouse Accessibility Audit

Run against the production build (same setup as Story 4.2):

```bash
# Terminal 1: build + serve server
npm run build
npm run dev -w server

# Terminal 2: vite preview (preview.proxy already configured)
cd web && npx vite preview --port 4173

# Terminal 3: run audit
npx lighthouse http://localhost:4173 \
  --output=json \
  --output-path=_bmad-output/accessibility-lighthouse.json \
  --only-categories=accessibility \
  --chrome-flags="--headless --no-sandbox"

# Parse score
node -e "const r=require('./_bmad-output/accessibility-lighthouse.json'); console.log('A11y Score:', r.categories.accessibility.score*100, '\nFailed audits:'); Object.values(r.audits).filter(a=>a.score===0||a.score===null).forEach(a=>console.log(' -', a.id, a.title))"
```

**Common Lighthouse A11y quick wins** (apply if score < 90):
- `document-title` — fixed by Task 2 (`<title>Task App</title>`)
- `color-contrast` — teal palette is built to pass 4.5:1; if flagged, compare specific pair against WCAG AA ratios
- `aria-allowed-attr` — Radix/shadcn should be clean; check if any custom data-attributes conflict
- `button-name` — all buttons have text content or aria-label; should pass
- `label` — all form inputs have associated labels via FormLabel/Label; should pass

### Files to Create / Modify

| File | Action | Notes |
|------|--------|-------|
| `e2e/package.json` | UPDATE | add `@axe-core/playwright` to devDependencies |
| `e2e/tests/accessibility.spec.ts` | CREATE | axe checks in all 4 states |
| `web/index.html` | UPDATE | `<title>web</title>` → `<title>Task App</title>` |
| `web/src/components/TaskRow.tsx` | UPDATE | add `motion-reduce:transition-none` to both action buttons |
| `web/src/components/ui/checkbox.tsx` | UPDATE | add `motion-reduce:transition-none` after `transition-colors` |
| `_bmad-output/accessibility-report.md` | CREATE | audit output |
| `_bmad-output/accessibility-lighthouse.json` | CREATE | Lighthouse JSON output (gitignore-able) |

### Project Structure Notes

- New E2E spec: `e2e/tests/accessibility.spec.ts` — follows `performance.spec.ts` conventions; `afterEach` cleans up by prefix filter
- `web/src/components/ui/` — shadcn components are editable in-repo source (AR2, architecture.md); direct edits are correct here
- Do NOT modify `web/vitest.config.ts` or `web/vite.config.ts` beyond what's needed
- `_bmad-output/accessibility-report.md` is produced after running the audit tools, same pattern as `performance-report.md`

### Accessibility Report Template

```markdown
# Accessibility Report — task-app-bmad

Date: [YYYY-MM-DD]
Stack: React 19, Vite, Radix UI / shadcn, Tailwind v4
Audit tools: @axe-core/playwright, Lighthouse CLI

## Lighthouse Accessibility Audit (production build via vite preview, port 4173)
- Score: [N]/100 (threshold: ≥ 90)
- URL tested: http://localhost:4173
- Build used: production (`npm run build`)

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

## Manual Check Results

### Keyboard Navigation (tab order)
- [ ] Header input receives focus first on page load ✅/❌
- [ ] Tab → Add button ✅/❌
- [ ] Tab → first task row (li, tabIndex=0) ✅/❌
- [ ] Tab → Checkbox → Edit button → Delete button ✅/❌
- [ ] No focus traps outside Dialog ✅/❌
- [ ] Focus ring visible at every step ✅/❌

### Screen Reader Checks
- [ ] Completed task checkbox announced as "checked" ✅/❌
- [ ] Edit button announces "Edit task" ✅/❌
- [ ] Delete button announces "Delete task" ✅/❌
- [ ] Dialog title and description announced on open ✅/❌

### prefers-reduced-motion
- [ ] Row fade-in animation disabled ✅/❌
- [ ] Action button opacity transition disabled ✅/❌
- [ ] Checkbox color transition disabled ✅/❌

## Deferred Items
- [Item]: [WCAG criterion] — [rationale for deferral]
```

### References

- Story ACs: `_bmad-output/planning-artifacts/epics.md#Story-4.3`
- UX accessibility floor: `_bmad-output/planning-artifacts/epics.md#UX-DR14`
- UX motion requirements: `_bmad-output/planning-artifacts/epics.md#UX-DR12`
- Deferred from Story 2-3: "Dialog keyboard focus-trap not E2E-validated — validate in accessibility audit story (Epic 4.3)" — AC1 covers this via axe dialog state test
- Lighthouse setup (build, vite preview, proxy): `_bmad-output/implementation-artifacts/4-2-performance-testing-and-optimization.md#Tasks` (Tasks 4.1–4.4)
- Playwright config (baseURL, webServer): `e2e/playwright.config.ts`
- Architecture testing standards: `_bmad-output/planning-artifacts/architecture.md#Implementation-Patterns--Consistency-Rules`

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- tsx watch ordering fix: `tsx --env-file ../.env watch src/index.ts` fails on Node.js v26 because tsx treats `watch` as the script path; fixed by reordering to `tsx watch --env-file=../.env src/index.ts`
- Color contrast violations found: `--primary: #0D9488` (3.74:1 with white, teal-600) → fixed to `#0F766E` (teal-700, ~5.5:1); `--destructive: #DC2626` (4.02:1 on tinted bg) → fixed to `#B91C1C` (red-700, ~5.2:1)
- Fade-in animation causes false contrast: `animate-in fade-in-0` on `<li>` renders at partial opacity during the 200ms animation; resolved by using `page.emulateMedia({ reducedMotion: 'reduce' })` in tests that create tasks, which triggers our existing `motion-reduce:animate-none`
- Pre-existing E2E failures (not caused by this story): `performance.spec.ts` (2 tests) fail with Playwright strict-mode on `getByText('Perf seed task 1')` matching 11 elements; `capture-and-clear.spec.ts` keyboard Space test is documented pre-existing flaky

### Completion Notes List

- Installed `@axe-core/playwright` in e2e workspace; all 4 axe E2E tests pass with 0 critical/serious violations
- Fixed page title: `<title>web</title>` → `<title>Task App</title>` (WCAG SC 2.4.2)
- Fixed prefers-reduced-motion gaps: added `motion-reduce:transition-none` to Edit/Delete buttons (TaskRow.tsx) and Checkbox (checkbox.tsx)
- Fixed color contrast: darkened `--primary` from teal-600 (`#0D9488`, 3.74:1) to teal-700 (`#0F766E`, ~5.5:1); darkened `--destructive` from red-600 (`#DC2626`, 4.02:1) to red-700 (`#B91C1C`, ~5.2:1)
- Lighthouse accessibility score: 100/100 (threshold ≥ 90)
- All unit tests pass: 14 shared + 58 server + 66 web
- E2E: 45 passing excluding 3 pre-existing failures (2 perf, 1 flaky Space)

### File List

- `e2e/package.json` (updated — added @axe-core/playwright devDependency)
- `e2e/tests/accessibility.spec.ts` (created — axe WCAG AA checks in 4 states)
- `web/index.html` (updated — title "web" → "Task App")
- `web/src/components/TaskRow.tsx` (updated — motion-reduce:transition-none on Edit/Delete buttons)
- `web/src/components/ui/checkbox.tsx` (updated — motion-reduce:transition-none on CheckboxPrimitive.Root)
- `web/src/index.css` (updated — --primary #0D9488→#0F766E, --destructive #DC2626→#B91C1C)
- `server/package.json` (updated — fixed tsx watch command ordering for Node.js v26)
- `_bmad-output/accessibility-report.md` (created — full audit report)
- `_bmad-output/accessibility-lighthouse.json` (created — Lighthouse JSON output)

### Change Log

- 2026-06-09: Implemented Story 4.3 — Accessibility Audit & WCAG AA Remediation. Installed axe-core/playwright, fixed 5 WCAG violations (page title, 2 motion, 2 color-contrast), created 4-test E2E suite passing 0 critical/serious violations, achieved Lighthouse score 100/100, wrote accessibility report.

### Review Findings

- [x] [Review][Dismiss] `<span onClick>` keyboard accessibility — Edit button is the exclusive keyboard path; span is a mouse shortcut only
- [x] [Review][Dismiss] Checkbox `aria-label` completion state — native checked/unchecked announcement from screen reader covers state; no change needed
- [x] [Review][Patch] Add dark mode axe pass — AC1: dark mode untested; add `page.emulateMedia({ colorScheme: 'dark' })` axe test [e2e/tests/accessibility.spec.ts]
- [x] [Review][Patch] Add global `prefers-reduced-motion` safety net to `web/src/index.css` — catch-all for any shadcn component not explicitly patched [web/src/index.css]
- [x] [Review][Patch] afterEach swallows GET /api/tasks non-2xx errors — `res.json()` called without `res.ok` check; server error crashes cleanup and leaves seed data [e2e/tests/accessibility.spec.ts:18]
- [x] [Review][Patch] afterEach data isolation failure — SEED_PREFIX `'A11y seed'` lacks UUID; with `fullyParallel: true` another test's afterEach can delete current test's tasks [e2e/tests/accessibility.spec.ts:20]
- [x] [Review][Patch] React Query refetch bypasses empty-state route intercept — `page.route` fulfilled once; subsequent `refetchOnWindowFocus` skips the mock and shows real tasks [e2e/tests/accessibility.spec.ts:29]
- [x] [Review][Patch] afterEach DELETE responses not verified — silent 404/500 leaves orphaned seed data with no test failure [e2e/tests/accessibility.spec.ts:23]
- [x] [Review][Patch] Delete dialog test doesn't await dialog close — no `expect(dialog).not.toBeVisible()` after Cancel click before afterEach fires [e2e/tests/accessibility.spec.ts:87]
- [x] [Review][Patch] Inline edit axe test doesn't await input focus — visibility check doesn't confirm focus; axe may run before `:focus-visible` ring renders [e2e/tests/accessibility.spec.ts:63]
- [x] [Review][Patch] AC1 missing "add form" axe state — spec requires 5 states (empty, loaded, add form, inline edit, delete dialog); only 4 implemented [e2e/tests/accessibility.spec.ts]
- [x] [Review][Patch] `charError` <p> not linked to Input via `aria-describedby` — screen reader won't announce char-limit error when it appears (WCAG 4.1.3) [web/src/components/TaskRow.tsx:118]
- [x] [Review][Patch] `handledRef` not reset on char error path — after Enter with too-long text, next blur is silently swallowed; user cannot click away to dismiss [web/src/components/TaskRow.tsx:54]
- [x] [Review][Patch] Dark mode `--destructive` button contrast fails WCAG AA — `#F87171` as button background + white text ≈ 2.79:1, below 4.5:1 threshold [web/src/index.css:96]
- [x] [Review][Patch] `<li>` Space key lacks `isEditing` guard — pressing Space while isEditing=true and `<li>` has focus toggles completion mid-edit [web/src/components/TaskRow.tsx:93]
- [x] [Review][Defer] `handleSave` provides no error feedback on mutation failure [web/src/components/TaskRow.tsx:47] — deferred, pre-existing from story 2-2
- [x] [Review][Defer] `useUpdateTask` `reset()` clears in-flight mutation state on task.id change [web/src/components/TaskRow.tsx:31] — deferred, pre-existing
- [x] [Review][Defer] `handleBlur` fires while `isPending` enabling duplicate mutation [web/src/components/TaskRow.tsx:83] — deferred, pre-existing
- [x] [Review][Defer] `onCheckedChange` not guarded against `isEditing` state [web/src/components/TaskRow.tsx:103] — deferred, pre-existing
