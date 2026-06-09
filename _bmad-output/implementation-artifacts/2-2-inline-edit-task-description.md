---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 2.2: Inline Edit Task Description

Status: done

## Story

As a **user**,
I want to click a task's text and edit it in place,
so that I can fix typos and update descriptions without leaving the list.

## Acceptance Criteria

1. **Given** an active or completed task row, **When** the user clicks the task description text, **Then** an input field replaces the description text, pre-seeded with the current text; focus is placed at the end of the input.

2. **Given** the inline edit input is open, **When** the user changes the text and presses Enter or moves focus away (blur), **Then** the description updates optimistically in the list immediately; `PATCH /api/tasks/:id` is sent with `{ "description": "<new text>" }`; on `onSettled` the list reconciles with the server response.

3. **Given** the inline edit input is open, **When** the user presses Escape, **Then** the input closes and the original description is restored; no API request is made.

4. **Given** the user saves an empty or whitespace-only description via Enter or blur, **When** client-side validation runs, **Then** the request is never sent; the input reverts to the prior description (edit mode closes).

5. **Given** the user saves a description longer than 500 characters, **When** client-side validation runs, **Then** the request is never sent; an inline character-limit error message is shown; edit mode stays open so the user can fix it.

6. **Given** the `PATCH /api/tasks/:id` request with `{ "description": "<new text>" }`, **When** the handler processes it, **Then** it returns `200` with the full updated task DTO (`id`, `description`, `completed`, `createdAt`).

7. **Given** a `PATCH` request for a non-existent `id`, **When** the handler processes it, **Then** it returns `404 { "error": { "code": "NOT_FOUND", "message": "..." } }`.

8. **Given** the PATCH request fails, **When** `onError` fires, **Then** the description reverts to the original text (cache snapshot restored); a Sonner toast displays "Couldn't save — check your connection and try again."; the user's edited text is NOT silently lost.

9. **Given** an edit is in-flight, **When** the user views the inline input, **Then** it is disabled and a spinner is shown; the Edit and Delete row action buttons are also disabled to prevent concurrent mutations on the same task.

10. **Given** the edit input is rendered, **When** the component mounts, **Then** it uses a real `<label>` (shadcn `FormLabel`, visually hidden with `sr-only`) for accessibility; the input has a visible focus ring matching `--ring`.

11. **Given** desktop viewport (≥ 640px), **When** a task row is not in edit mode, **Then** the Edit (pencil) icon button is visible on hover only; `aria-label="Edit task"` is always present regardless of viewport.

12. **Given** mobile viewport (< 640px), **When** a task row is not in edit mode, **Then** the Edit icon button is always visible (no hover dependency); tap target ≥ 44×44px.

## Tasks / Subtasks

- [x] Task 1: Extend `web/src/components/TaskRow.tsx` with inline edit UI and logic (AC: 1, 2, 3, 4, 5, 9, 10, 11, 12)
  - [x] Add `useState<boolean>` for `isEditing` and `useState<string>` for `editValue`; add `useState<boolean>` for `charError` (>500 chars inline error)
  - [x] Add `useRef<HTMLInputElement>(null)` as `editInputRef` for auto-focus
  - [x] Add a `useRef<boolean>(false)` as `handledRef` to guard against blur/Enter double-save (see Dev Notes)
  - [x] Add `useEffect` watching `isEditing` that calls `editInputRef.current?.focus()` and positions cursor at end via `setSelectionRange`
  - [x] Add `group` class to the `<li>` to enable Tailwind group-hover utilities
  - [x] Implement `enterEdit()` helper: reset `handledRef`, `setCharError(false)`, `setEditValue(task.description)`, `setIsEditing(true)`
  - [x] Implement `handleSave()`: if empty/whitespace → close edit, revert (no API); if >500 chars → set `charError=true`, stay in edit mode (no API); if same as original → close edit, no API; else → `mutate({ id, description: trimmed })`, close edit
  - [x] Implement `handleCancel()`: set `handledRef.current=true`, `setIsEditing(false)`, `setEditValue(task.description)`, `setCharError(false)`
  - [x] Wire `onKeyDown` on input: Enter → `handledRef.current=true`, call `handleSave()`; Escape → call `handleCancel()`
  - [x] Wire `onBlur` on input: if `handledRef.current` is true → reset it and return; else call `handleSave()`
  - [x] Render edit mode: `<Label className="sr-only">` + `<Input ref={editInputRef} ...>` + conditional `<p>` for char error
  - [x] Render view mode: `<span onClick={enterEdit} className="cursor-pointer ...">` (keep existing completed styling)
  - [x] Add Edit button: Lucide `Pencil` icon, `aria-label="Edit task"`, `onClick={enterEdit}`, `disabled={isPending}`, hover-visibility classes (see Dev Notes)
  - [x] Add Delete button placeholder: Lucide `Trash2` icon, `aria-label="Delete task"`, `onClick={() => {}}`, `disabled={isPending}`, same hover-visibility classes (Story 2.3 will wire the dialog)
  - [x] Verify Space-on-`<li>` handler from Story 2.1 is unaffected (input's own `onKeyDown` intercepts keys first; `e.target !== e.currentTarget` guard on `<li>` still works)

- [x] Task 2: Extend `web/src/components/TaskRow.test.tsx` with edit mode unit tests (AC: 1, 2, 3, 4, 9, 11)
  - [x] Test: clicking description `<span>` enters edit mode — input appears with value pre-seeded to task description
  - [x] Test: clicking Edit button enters edit mode — same behavior as clicking description
  - [x] Test: typing new text and pressing Enter calls `mutate` with `{ id: 'task-1', description: 'new text' }`
  - [x] Test: pressing Escape exits edit mode, original description `<span>` restored, `mutate` not called
  - [x] Test: blurring input with empty text exits edit mode, original description restored, `mutate` not called
  - [x] Test: blurring input with unchanged text exits edit mode, `mutate` not called
  - [x] Test: edit input is disabled while `isPending=true` (mock `isPending: true`)
  - [x] Test: Edit button has `aria-label="Edit task"`
  - [x] Test: Delete button has `aria-label="Delete task"` (placeholder button added this story; full dialog test in Story 2.3)

- [x] Task 3: Add description PATCH integration tests to `server/src/routes/tasks.routes.test.ts` (AC: 6, 7)
  - [x] Test: `PATCH /api/tasks/:id` with `{ description: "Updated text" }` → `200`, `description` matches, `completed` unchanged
  - [x] Test: `PATCH /api/tasks/:id` with `{ description: "" }` → `400 VALIDATION_ERROR`
  - [x] Test: `PATCH /api/tasks/:id` with description of 501 chars → `400 VALIDATION_ERROR`
  - [x] Test: `PATCH /api/tasks/:id` with `{ description: "New", completed: true }` simultaneously → `200`, both fields updated in response

- [x] Task 4: Add Story 2.2 E2E tests to `e2e/tests/capture-and-clear.spec.ts` (AC: 1, 2, 3, 4, 8, 12)
  - [x] Test: edit todo — click description → input appears with pre-seeded text → clear → type "Updated task" → Enter → updated text visible in list
  - [x] Test: cancel edit — click description to open edit → press Escape → original text restored, input gone, no PATCH request made
  - [x] Test: empty save reverts — open edit → clear all text → blur input → original text restored, no PATCH request sent
  - [x] Test: error handling — intercept PATCH with 500 → description reverts to original → toast "Couldn't save…" visible
  - [x] Test: mobile edit button — set viewport 375×812 → Edit button visible without hover (assert `opacity-100` or simply visible); tap target height ≥ 44px

## Dev Notes

### Current State of Files Being Modified

**`web/src/components/TaskRow.tsx` — current state (READ before implementing):**
```tsx
// imports: cn, Task, Checkbox, useUpdateTask
// <li tabIndex={0} className="flex items-center gap-3 ..."
//   onKeyDown: Space-on-li toggle (e.target === e.currentTarget guard from Story 2.1)
// > <Checkbox> | <span>{task.description}</span> </li>
```
No Edit button, no isEditing state, no inline input. Must preserve all Story 2.1 behavior.

**`web/src/components/TaskRow.test.tsx` — current state:**
9 tests covering: checkbox state/styling, click handlers, isPending, aria-label, Space-on-li (including isPending guard). All 9 must remain green after this story.

**`server/src/routes/tasks.routes.test.ts` — current state:**
Has PATCH tests for `completed` toggle, UUID validation (400), 404, empty body (400), and ordering. Missing: description-specific PATCH tests. Add to the existing `describe('PATCH /api/tasks/:id')` block.

**Files that need NO changes:**
- `shared/src/task.ts` — `taskPatchSchema` already accepts `{ completed?: boolean; description?: string }` with `.refine()` requiring at least one field; `MAX_DESCRIPTION_LENGTH = 500` exported
- `server/src/routes/tasks.ts` — PATCH route already validates description via `taskPatchSchema` and calls `taskRepo.update()`
- `server/src/repo/taskRepo.ts` — `update()` already merges description field correctly
- `web/src/hooks/useUpdateTask.ts` — already accepts `{ id, completed?, description? }`; optimistic update `{ ...t, ...vars }` spread applies description correctly; `onError` restores snapshot (description rollback works)
- `web/src/lib/apiClient.ts` — `updateTask(id, { completed?, description? })` already typed and implemented

### New Imports for TaskRow.tsx

```tsx
import { useState, useEffect, useRef } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { FormLabel } from '@/components/ui/form'
import { MAX_DESCRIPTION_LENGTH } from '@task-app/shared'
```

### Blur / Enter Double-Save Guard Pattern

When the user presses Enter, `onKeyDown` fires and `onBlur` may also fire (React behavior when input unmounts while focused is not guaranteed — safest to guard explicitly):

```tsx
const handledRef = useRef(false)

const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key === 'Enter') {
    e.preventDefault()
    handledRef.current = true
    handleSave()
  }
  if (e.key === 'Escape') {
    e.preventDefault()
    handleCancel() // handleCancel also sets handledRef=true
  }
}

const handleBlur = () => {
  if (handledRef.current) {
    handledRef.current = false
    return
  }
  handleSave()
}

const handleCancel = () => {
  handledRef.current = true
  setIsEditing(false)
  setEditValue(task.description)
  setCharError(false)
}

const enterEdit = () => {
  handledRef.current = false
  setCharError(false)
  setEditValue(task.description)
  setIsEditing(true)
}
```

### handleSave Logic

```tsx
const handleSave = () => {
  const trimmed = editValue.trim()
  if (!trimmed) {
    // Empty → revert, exit edit
    setIsEditing(false)
    return
  }
  if (trimmed.length > MAX_DESCRIPTION_LENGTH) {
    // Too long → show error, stay in edit mode
    setCharError(true)
    return
  }
  setCharError(false)
  if (trimmed !== task.description) {
    mutate({ id: task.id, description: trimmed })
  }
  setIsEditing(false)
}
```

### Auto-Focus on Edit Entry

```tsx
useEffect(() => {
  if (isEditing && editInputRef.current) {
    const el = editInputRef.current
    el.focus()
    const len = el.value.length
    el.setSelectionRange(len, len)
  }
}, [isEditing])
```

### Edit/Delete Button Visibility (Desktop Hover vs Mobile Always-On)

Add `group` class to the `<li>`. Button classes:

```
className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-2"
```

- Mobile (`< sm` / `< 640px`): `opacity-100` — always visible
- Desktop (`≥ sm` / `≥ 640px`): `opacity-0` at rest, `opacity-100` on `group:hover`

Tap target ≥ 44×44px: use `p-2` with `h-11 w-11` or `min-h-[44px] min-w-[44px]` on the button.

### Row Structure (simplified — actual Tailwind classes in full detail are your call)

```tsx
<li
  tabIndex={0}
  className="group flex items-center gap-3 py-4 border-b border-border last:border-b-0 animate-in fade-in-0 slide-in-from-top-2 duration-200 motion-reduce:animate-none"
  onKeyDown={(e) => {
    // Existing Space-on-li toggle from Story 2.1 — keep exactly as-is
    if (e.key === ' ' && e.target === e.currentTarget && !isPending) {
      e.preventDefault()
      toggleTask({ id: task.id, completed: !task.completed })
    }
  }}
>
  <Checkbox ... />          {/* unchanged from Story 2.1 */}

  {isEditing ? (
    <div className="flex-1 flex flex-col gap-1">
      <FormLabel className="sr-only" htmlFor={`edit-${task.id}`}>Edit task</FormLabel>
      <Input
        id={`edit-${task.id}`}
        ref={editInputRef}
        value={editValue}
        onChange={(e) => { setEditValue(e.target.value); setCharError(false) }}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        disabled={isPending}
        className="h-auto py-0 px-1 text-sm"
      />
      {charError && (
        <p className="text-xs text-destructive">
          Description must be {MAX_DESCRIPTION_LENGTH} characters or fewer
        </p>
      )}
    </div>
  ) : (
    <span
      className={cn(
        'flex-1 cursor-pointer text-sm',
        task.completed && 'line-through opacity-50 text-muted-foreground',
      )}
      onClick={enterEdit}
    >
      {task.description}
    </span>
  )}

  {/* Edit button */}
  <button
    aria-label="Edit task"
    onClick={enterEdit}
    disabled={isPending}
    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-2 rounded-md hover:bg-muted"
  >
    {isPending && isEditing ? <Spinner /> : <Pencil className="h-4 w-4" />}
  </button>

  {/* Delete button placeholder — onClick wired in Story 2.3 */}
  <button
    aria-label="Delete task"
    onClick={() => {}}
    disabled={isPending}
    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-2 rounded-md hover:bg-muted"
  >
    <Trash2 className="h-4 w-4 text-destructive" />
  </button>
</li>
```

Note on the spinner: only show spinner on the Edit button when the mutation from an edit is in-flight (i.e., `isPending && isEditing` OR track separately with a ref). Alternatively, skip the spinner on the button and just rely on input `disabled` state — the story AC says "a spinner is shown" but the simplest compliant approach is the input `disabled` + a loading indicator within the edit section.

### What Must Be Preserved from Story 2.1

- `tabIndex={0}` on `<li>` — for keyboard navigation (Tab to row, Space to toggle)
- The `onKeyDown` on `<li>` with `e.target === e.currentTarget` guard — Space-to-toggle ONLY fires when `<li>` itself is the event target; when the inline input has focus, `e.target` is the input, not the `<li>`, so the guard naturally prevents interference
- `Checkbox` props: `checked`, `disabled`, `aria-label`, `onCheckedChange` — unchanged
- All 9 existing tests in `TaskRow.test.tsx` — must stay green

### E2E Test Patterns (from Story 2.1)

Route interception for PATCH:
```typescript
await page.route('/api/tasks/t1', async (route) => {
  if (route.request().method() === 'PATCH') {
    await route.fulfill({ status: 200, contentType: 'application/json',
      body: JSON.stringify({ id: 't1', description: 'Updated task', completed: false,
        createdAt: '2026-06-09T00:00:00.000Z' }) })
  } else {
    await route.fulfill({ ... })
  }
})
```

For testing "no PATCH sent" (cancel/empty), assert `page.route` handler NOT called or use request listener:
```typescript
const patchRequests: string[] = []
page.on('request', (req) => {
  if (req.method() === 'PATCH') patchRequests.push(req.url())
})
// ... interact ...
expect(patchRequests).toHaveLength(0)
```

### Architecture Compliance

- [AR10] `useUpdateTask` hook is the only data-entry point — `TaskRow` calls `mutate`, never `apiClient` directly
- [AR11] `apiClient.updateTask` already typed with `{ completed?, description? }`
- [AR12] Unit tests co-located as `TaskRow.test.tsx`; E2E in `e2e/tests/capture-and-clear.spec.ts`
- [AR13] Zod `taskPatchSchema` (server-side) + `MAX_DESCRIPTION_LENGTH` (client-side) enforce description constraints
- [UX-DR6] Inline edit: click → input pre-seeded → Enter/blur saves → Esc cancels → empty reverts
- [UX-DR11] Optimistic update on `onMutate`; rollback + toast on `onError` (already in `useUpdateTask`)
- [UX-DR12] Enter commits edit, Esc cancels, Tab order follows visual order
- [UX-DR13] Touch targets ≥ 44×44px; row actions always visible on mobile (< 640px)
- [UX-DR14] `aria-label="Edit task"` always present; `FormLabel` with `sr-only` on edit input; Delete button `aria-label="Delete task"`

### Project Structure Notes

Files being modified (all UPDATE, no new files):
- `web/src/components/TaskRow.tsx` — major extension: edit state, edit UI, Edit/Delete buttons
- `web/src/components/TaskRow.test.tsx` — extend with edit mode tests
- `server/src/routes/tasks.routes.test.ts` — extend with description PATCH tests
- `e2e/tests/capture-and-clear.spec.ts` — extend with Story 2.2 test describe block

No new files created this story. `DeleteTaskDialog.tsx` and `useDeleteTask.ts` are deferred to Story 2.3.

### References

- [Source: _bmad-output/planning-artifacts/epics.md#Story 2.2: Inline Edit Task Description]
- [Source: _bmad-output/planning-artifacts/ux-designs/ux-task-app-bmad-2026-06-08/EXPERIENCE.md#Component Patterns — Inline edit]
- [Source: _bmad-output/planning-artifacts/ux-designs/ux-task-app-bmad-2026-06-08/EXPERIENCE.md#Accessibility Floor]
- [Source: _bmad-output/planning-artifacts/ux-designs/ux-task-app-bmad-2026-06-08/EXPERIENCE.md#Interaction Primitives]
- [Source: _bmad-output/planning-artifacts/architecture.md#Frontend Architecture — State management patterns (TanStack Query)]
- [Source: _bmad-output/planning-artifacts/architecture.md#Implementation Patterns — Communication Patterns]
- [Source: web/src/components/TaskRow.tsx — current implementation to extend]
- [Source: web/src/hooks/useUpdateTask.ts — no changes needed; description already supported]
- [Source: shared/src/task.ts — MAX_DESCRIPTION_LENGTH, taskPatchSchema]
- [Source: _bmad-output/implementation-artifacts/2-1-complete-reopen-task.md — previous story learnings]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List

- web/src/components/TaskRow.tsx (UPDATE)
- web/src/components/TaskRow.test.tsx (UPDATE)
- server/src/routes/tasks.routes.test.ts (UPDATE)
- e2e/tests/capture-and-clear.spec.ts (UPDATE)

## Senior Developer Review (AI)

**Review Date:** 2026-06-09
**Outcome:** Changes Requested
**Layers Run:** Blind Hunter, Edge Case Hunter, Acceptance Auditor

### Review Follow-ups (AI)

- [x] [Review][Decision] Label vs FormLabel — AC10 wording was overly prescriptive; `Label` from `@/components/ui/label` satisfies the accessibility requirement identically; `FormLabel` requires react-hook-form context not present here. **Dismissed — accepted.**

- [x] [Review][Patch] No spinner rendered while edit is in-flight — Added `<Loader2>` spinner inside edit div wrapper when `isPending`; `Loader2` imported from lucide-react [TaskRow.tsx]

- [x] [Review][Patch] Edit button remains active while isEditing=true, wiping in-progress edits — Added `isEditing` to disabled condition: `disabled={isPending || isEditing}` [TaskRow.tsx]

- [x] [Review][Patch] Description span and Edit button can be activated while isPending=true — Added `isPending` guard to span `onClick`; removed `cursor-pointer` when pending [TaskRow.tsx]

- [x] [Review][Patch] No unit test for >500-char charError display — Added test using `fireEvent.change` for 501-char value; asserts error message visible, textbox still present, mutate not called [TaskRow.test.tsx]

- [x] [Review][Patch] No unit test for blur-save with changed text — Added test: enter edit, clear, type new value, tab; asserts mutate called with new description [TaskRow.test.tsx]

- [x] [Review][Patch] No E2E test for desktop hover-only Edit button visibility — Added test at 1280px: asserts `opacity: 0` at rest, `opacity: 1` after row hover [e2e/tests/capture-and-clear.spec.ts]

- [x] [Review][Patch] No E2E test for leading/trailing whitespace trim behavior — Added test: fill `"  New task  "`, press Enter, assert PATCH body.description === `"New task"` [e2e/tests/capture-and-clear.spec.ts]

- [x] [Review][Defer] Input focus ring uses `ring/50` opacity rather than full `--ring` [TaskRow.tsx / ui/input.tsx] — deferred, Shadcn Input default; not introduced by this story

- [x] [Review][Defer] `apiClient.updateTask` sends `id` in patch body alongside URL param [web/src/lib/apiClient.ts] — deferred, pre-existing; Zod strips unknown fields server-side

- [x] [Review][Defer] `toggleTask` alias name misleads — used for both `completed` and `description` mutations [TaskRow.tsx:16] — deferred, pre-existing cosmetic issue
