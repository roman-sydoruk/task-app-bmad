# Test Automation Summary — Epic 1

Generated: 2026-06-09

## Generated Tests

### Unit / Integration Tests (Vitest)

- [x] `web/src/lib/apiClient.test.ts` — HTTP request wrapper: success path, error parsing, ApiError shape
- [x] `web/src/hooks/useCreateTask.test.tsx` — Optimistic mutation: onMutate prepend, onError per-item rollback + toast, concurrent mutation safety, onSettled invalidate
- [x] `web/src/components/AddTaskForm.test.tsx` — Form: renders, validation blocks submit, resets on success, shows spinner while pending, error restores input, calls mutation with trimmed description

### E2E Tests (Playwright / Chromium)

#### `e2e/tests/capture-and-clear.spec.ts`

Story 1.3 Shell:
- [x] Empty state shows friendly prompt
- [x] Loading skeleton appears while fetching
- [x] Responsive — mobile: no horizontal scroll, text ≥ 16px
- [x] Responsive — desktop: task list centered at max-w-xl

Story 1.4 Optimistic Add:
- [x] KF-1: add task via Enter — appears at top, input clears and refocuses
- [x] Empty state disappears after first task is added
- [x] Rapid entry: 3 tasks appear in newest-first order
- [x] Error — network failure: optimistic task removed, toast shown, input restored
- [x] KF-2: 500 response — rollback, toast visible, subsequent add works

#### `e2e/tests/task-list.spec.ts`

- [x] Renders all tasks returned by the API
- [x] Renders active tasks before completed tasks (server order preserved)
- [x] Completed task is visually distinguished (line-through / dimmed)
- [x] GET 500 — error state message is shown
- [x] Task rows are keyboard-focusable via Tab

#### `e2e/tests/form-validation.spec.ts`

Add Task Form Validation:
- [x] AC3: empty submit shows validation message; no POST sent
- [x] AC3: whitespace-only submit shows validation message; no POST sent
- [x] AC4: 501-char description shows character-limit message; no POST sent
- [x] AC4: 500-char description is accepted and POST is sent

Keyboard Navigation:
- [x] AC7: Add button shows spinner and is disabled while request is in-flight
- [x] AC9: Tab from input moves focus to Add button
- [x] AC9: Enter key in input submits the task
- [x] AC9: Tab from Add button focuses first task row

## Coverage

| Area | Covered | Notes |
|---|---|---|
| Task list display (GET) | ✅ | All tasks render, ordering, completed styling, error state |
| Empty state | ✅ | Shown on initial load, disappears after first add |
| Loading skeleton | ✅ | Visible while fetch pending |
| Add form — happy path | ✅ | Enter key and button click, input reset, refocus |
| Add form — validation | ✅ | Empty, whitespace, 501-char blocked; 500-char accepted |
| Optimistic update | ✅ | Immediate prepend, rollback on error |
| Error handling | ✅ | Network abort and 500 both trigger rollback + toast |
| Keyboard navigation | ✅ | Tab order (input → button → row), Enter submits |
| Accessibility — spinner | ✅ | aria-label "Adding…" tested |
| Responsive layout | ✅ | Mobile no-scroll, desktop max-w-xl |

## Test Run Result

```
22 passed (5.0s)  [chromium]
```

## Next Steps

- Run tests in CI on every PR
- Epic 2 stories (toggle, edit, delete) will require new E2E coverage in a follow-up QA pass
