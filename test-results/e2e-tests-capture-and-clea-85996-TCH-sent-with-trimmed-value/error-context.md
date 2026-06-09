# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: e2e/tests/capture-and-clear.spec.ts >> Story 2.2 — Inline Edit Task Description >> whitespace trim: leading/trailing spaces trimmed before save; PATCH sent with trimmed value
- Location: e2e/tests/capture-and-clear.spec.ts:476:7

# Error details

```
Error: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
Call log:
  - navigating to "/", waiting until "load"

```

# Test source

```ts
  394 |     })
  395 | 
  396 |     await page.goto('/')
  397 |     await page.getByText('Buy milk').click()
  398 |     await expect(page.getByRole('textbox', { name: 'Edit task' })).toBeVisible()
  399 |     await page.keyboard.press('Escape')
  400 |     await expect(page.getByRole('textbox', { name: 'Edit task' })).not.toBeVisible()
  401 |     await expect(page.getByText('Buy milk')).toBeVisible()
  402 |     expect(patchRequests).toHaveLength(0)
  403 |   })
  404 | 
  405 |   test('empty save reverts: clear text and blur restores original without API call', async ({ page }) => {
  406 |     const patchRequests: string[] = []
  407 |     await page.route('/api/tasks', (route) =>
  408 |       route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
  409 |     )
  410 |     page.on('request', (req) => {
  411 |       if (req.method() === 'PATCH') patchRequests.push(req.url())
  412 |     })
  413 | 
  414 |     await page.goto('/')
  415 |     await page.getByText('Buy milk').click()
  416 |     const input = page.getByRole('textbox', { name: 'Edit task' })
  417 |     await input.clear()
  418 |     await input.blur()
  419 |     await expect(page.getByRole('textbox', { name: 'Edit task' })).not.toBeVisible()
  420 |     await expect(page.getByText('Buy milk')).toBeVisible()
  421 |     expect(patchRequests).toHaveLength(0)
  422 |   })
  423 | 
  424 |   test('error handling: PATCH 500 causes description to revert and toast to appear', async ({ page }) => {
  425 |     await page.route('/api/tasks', (route) =>
  426 |       route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
  427 |     )
  428 |     await page.route('/api/tasks/t1', async (route) => {
  429 |       if (route.request().method() === 'PATCH') {
  430 |         await route.fulfill({ status: 500, contentType: 'application/json', body: '{}' })
  431 |       } else {
  432 |         await route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') })
  433 |       }
  434 |     })
  435 | 
  436 |     await page.goto('/')
  437 |     await page.getByText('Buy milk').click()
  438 |     const input = page.getByRole('textbox', { name: 'Edit task' })
  439 |     await input.clear()
  440 |     await input.fill('Will fail')
  441 |     await page.keyboard.press('Enter')
  442 |     await expect(page.getByText("Couldn't save — check your connection and try again.")).toBeVisible()
  443 |     await expect(page.getByText('Buy milk')).toBeVisible()
  444 |   })
  445 | 
  446 |   test('mobile edit button: always visible at 375px viewport, tap target ≥ 44px', async ({ page }) => {
  447 |     await page.route('/api/tasks', (route) =>
  448 |       route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
  449 |     )
  450 |     await page.setViewportSize({ width: 375, height: 812 })
  451 |     await page.goto('/')
  452 | 
  453 |     const editBtn = page.getByRole('button', { name: 'Edit task' })
  454 |     await expect(editBtn).toBeVisible()
  455 |     const box = await editBtn.boundingBox()
  456 |     expect(box?.height).toBeGreaterThanOrEqual(44)
  457 |     expect(box?.width).toBeGreaterThanOrEqual(44)
  458 |   })
  459 | 
  460 |   test('desktop edit button: hidden at rest, revealed on row hover at ≥640px', async ({ page }) => {
  461 |     await page.route('/api/tasks', (route) =>
  462 |       route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
  463 |     )
  464 |     await page.setViewportSize({ width: 1280, height: 800 })
  465 |     await page.goto('/')
  466 | 
  467 |     const editBtn = page.getByRole('button', { name: 'Edit task' })
  468 |     // At rest: sm:opacity-0 applies — button is opacity 0
  469 |     await expect(editBtn).toHaveCSS('opacity', '0')
  470 | 
  471 |     // On row hover: sm:group-hover:opacity-100 applies
  472 |     await page.locator('li').filter({ hasText: 'Buy milk' }).hover()
  473 |     await expect(editBtn).toHaveCSS('opacity', '1')
  474 |   })
  475 | 
  476 |   test('whitespace trim: leading/trailing spaces trimmed before save; PATCH sent with trimmed value', async ({ page }) => {
  477 |     let patchBody: string | null = null
  478 |     await page.route('/api/tasks', (route) =>
  479 |       route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
  480 |     )
  481 |     await page.route('/api/tasks/t1', async (route) => {
  482 |       if (route.request().method() === 'PATCH') {
  483 |         patchBody = route.request().postData()
  484 |         await route.fulfill({
  485 |           status: 200,
  486 |           contentType: 'application/json',
  487 |           body: JSON.stringify({ id: 't1', description: 'New task', completed: false, createdAt: '2026-06-09T00:00:00.000Z' }),
  488 |         })
  489 |       } else {
  490 |         await route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') })
  491 |       }
  492 |     })
  493 | 
> 494 |     await page.goto('/')
      |                ^ Error: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
  495 |     await page.getByText('Buy milk').click()
  496 |     const input = page.getByRole('textbox', { name: 'Edit task' })
  497 |     await input.fill('  New task  ')
  498 |     await page.keyboard.press('Enter')
  499 | 
  500 |     expect(patchBody).not.toBeNull()
  501 |     const body = JSON.parse(patchBody!)
  502 |     expect(body.description).toBe('New task')
  503 |   })
  504 | })
  505 | 
  506 | test.describe('Story 2.3 — Delete Task with Confirmation', () => {
  507 |   const makeTask = (id: string, description: string, completed = false) =>
  508 |     JSON.stringify([{ id, description, completed, createdAt: '2026-06-09T00:00:00.000Z' }])
  509 | 
  510 |   test('delete todo: dialog opens, confirm removes task immediately', async ({ page }) => {
  511 |     await page.setViewportSize({ width: 375, height: 812 })
  512 |     let deleted = false
  513 |     await page.route('/api/tasks', (route) =>
  514 |       route.fulfill({
  515 |         status: 200,
  516 |         contentType: 'application/json',
  517 |         body: deleted ? '[]' : makeTask('t1', 'Buy milk'),
  518 |       }),
  519 |     )
  520 |     await page.route('/api/tasks/t1', async (route) => {
  521 |       if (route.request().method() === 'DELETE') {
  522 |         deleted = true
  523 |         await route.fulfill({ status: 204, body: '' })
  524 |       }
  525 |     })
  526 | 
  527 |     await page.goto('/')
  528 |     await expect(page.getByText('Buy milk')).toBeVisible()
  529 | 
  530 |     await page.getByRole('button', { name: 'Delete task' }).click()
  531 |     await expect(page.getByRole('dialog')).toBeVisible()
  532 |     await expect(page.getByText("Delete this task? This can't be undone.")).toBeVisible()
  533 | 
  534 |     await page.getByRole('button', { name: 'Delete' }).click()
  535 |     await expect(page.getByText('Buy milk')).not.toBeVisible()
  536 |   })
  537 | 
  538 |   test('cancel delete: clicking Cancel keeps task in list and makes no DELETE request', async ({ page }) => {
  539 |     await page.setViewportSize({ width: 375, height: 812 })
  540 |     const deleteRequests: string[] = []
  541 |     await page.route('/api/tasks', (route) =>
  542 |       route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
  543 |     )
  544 |     page.on('request', (req) => {
  545 |       if (req.method() === 'DELETE') deleteRequests.push(req.url())
  546 |     })
  547 | 
  548 |     await page.goto('/')
  549 |     await page.getByRole('button', { name: 'Delete task' }).click()
  550 |     await expect(page.getByRole('dialog')).toBeVisible()
  551 | 
  552 |     await page.getByRole('button', { name: 'Cancel' }).click()
  553 |     await expect(page.getByRole('dialog')).not.toBeVisible()
  554 |     await expect(page.getByText('Buy milk')).toBeVisible()
  555 |     expect(deleteRequests).toHaveLength(0)
  556 |   })
  557 | 
  558 |   test('Escape closes dialog and keeps task in list', async ({ page }) => {
  559 |     await page.setViewportSize({ width: 375, height: 812 })
  560 |     await page.route('/api/tasks', (route) =>
  561 |       route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
  562 |     )
  563 | 
  564 |     await page.goto('/')
  565 |     await page.getByRole('button', { name: 'Delete task' }).click()
  566 |     await expect(page.getByRole('dialog')).toBeVisible()
  567 | 
  568 |     await page.keyboard.press('Escape')
  569 |     await expect(page.getByRole('dialog')).not.toBeVisible()
  570 |     await expect(page.getByText('Buy milk')).toBeVisible()
  571 |   })
  572 | 
  573 |   test('deleting last task shows EmptyState', async ({ page }) => {
  574 |     await page.setViewportSize({ width: 375, height: 812 })
  575 |     let deleted = false
  576 |     await page.route('/api/tasks', (route) =>
  577 |       route.fulfill({
  578 |         status: 200,
  579 |         contentType: 'application/json',
  580 |         body: deleted ? '[]' : makeTask('t1', 'Buy milk'),
  581 |       }),
  582 |     )
  583 |     await page.route('/api/tasks/t1', async (route) => {
  584 |       if (route.request().method() === 'DELETE') {
  585 |         deleted = true
  586 |         await route.fulfill({ status: 204, body: '' })
  587 |       }
  588 |     })
  589 | 
  590 |     await page.goto('/')
  591 |     await page.getByRole('button', { name: 'Delete task' }).click()
  592 |     await page.getByRole('button', { name: 'Delete' }).click()
  593 | 
  594 |     await expect(page.getByText('Nothing here yet. Add your first task above.')).toBeVisible()
```