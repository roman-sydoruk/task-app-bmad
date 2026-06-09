# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: e2e/tests/capture-and-clear.spec.ts >> Story 2.2 — Inline Edit Task Description >> cancel edit: press Escape restores original text without API call
- Location: e2e/tests/capture-and-clear.spec.ts:387:7

# Error details

```
Error: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
Call log:
  - navigating to "/", waiting until "load"

```

# Test source

```ts
  296 |     await page.goto('/')
  297 |     const checkbox = page.getByRole('checkbox', { name: 'Buy milk' })
  298 |     await expect(checkbox).toBeVisible()
  299 |     await checkbox.click()
  300 | 
  301 |     const span = page.getByText('Buy milk')
  302 |     await expect(span).not.toHaveClass(/line-through/)
  303 |     await expect(span).not.toHaveClass(/opacity-50/)
  304 |   })
  305 | 
  306 |   test('error handling: checkbox reverts and toast visible on 500', async ({ page }) => {
  307 |     await page.route('/api/tasks', (route) =>
  308 |       route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk', false) }),
  309 |     )
  310 |     await page.route('/api/tasks/t1', (route) =>
  311 |       route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }),
  312 |     )
  313 | 
  314 |     await page.goto('/')
  315 |     const checkbox = page.getByRole('checkbox', { name: 'Buy milk' })
  316 |     await checkbox.click()
  317 | 
  318 |     await expect(
  319 |       page.getByText("Couldn't save — check your connection and try again."),
  320 |     ).toBeVisible()
  321 | 
  322 |     // After rollback the checkbox returns to unchecked
  323 |     await expect(checkbox).toHaveAttribute('data-state', 'unchecked')
  324 |   })
  325 | 
  326 |   test('keyboard: Space on focused task row <li> toggles checkbox', async ({ page }) => {
  327 |     await page.route('/api/tasks', (route) =>
  328 |       route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk', false) }),
  329 |     )
  330 |     await page.route('/api/tasks/t1', (route) =>
  331 |       route.fulfill({
  332 |         status: 200,
  333 |         contentType: 'application/json',
  334 |         body: JSON.stringify({ id: 't1', description: 'Buy milk', completed: true, createdAt: '2026-06-09T00:00:00.000Z' }),
  335 |       }),
  336 |     )
  337 | 
  338 |     await page.goto('/')
  339 |     // Focus the <li> row element itself (not the inner checkbox) — tests the onKeyDown handler
  340 |     const row = page.locator('li').filter({ hasText: 'Buy milk' })
  341 |     await row.focus()
  342 |     await page.keyboard.press('Space')
  343 | 
  344 |     const checkbox = page.getByRole('checkbox', { name: 'Buy milk' })
  345 |     await expect(checkbox).toHaveAttribute('data-state', 'checked')
  346 |   })
  347 | })
  348 | 
  349 | test.describe('Story 2.2 — Inline Edit Task Description', () => {
  350 |   const makeTask = (id: string, description: string, completed = false) =>
  351 |     JSON.stringify([{ id, description, completed, createdAt: '2026-06-09T00:00:00.000Z' }])
  352 | 
  353 |   test('edit todo: click description → input pre-seeded → type new text → Enter → updated text visible', async ({ page }) => {
  354 |     let patched = false
  355 |     await page.route('/api/tasks', (route) =>
  356 |       route.fulfill({
  357 |         status: 200,
  358 |         contentType: 'application/json',
  359 |         body: patched ? makeTask('t1', 'Updated task') : makeTask('t1', 'Buy milk'),
  360 |       }),
  361 |     )
  362 |     await page.route('/api/tasks/t1', async (route) => {
  363 |       if (route.request().method() === 'PATCH') {
  364 |         patched = true
  365 |         await route.fulfill({
  366 |           status: 200,
  367 |           contentType: 'application/json',
  368 |           body: JSON.stringify({ id: 't1', description: 'Updated task', completed: false, createdAt: '2026-06-09T00:00:00.000Z' }),
  369 |         })
  370 |       } else {
  371 |         await route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', patched ? 'Updated task' : 'Buy milk') })
  372 |       }
  373 |     })
  374 | 
  375 |     await page.goto('/')
  376 |     await page.getByText('Buy milk').click()
  377 |     const input = page.getByRole('textbox', { name: 'Edit task' })
  378 |     await expect(input).toBeVisible()
  379 |     await expect(input).toHaveValue('Buy milk')
  380 |     await input.clear()
  381 |     await input.fill('Updated task')
  382 |     await page.keyboard.press('Enter')
  383 |     await expect(page.getByText('Updated task')).toBeVisible()
  384 |     await expect(page.getByRole('textbox', { name: 'Edit task' })).not.toBeVisible()
  385 |   })
  386 | 
  387 |   test('cancel edit: press Escape restores original text without API call', async ({ page }) => {
  388 |     const patchRequests: string[] = []
  389 |     await page.route('/api/tasks', (route) =>
  390 |       route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
  391 |     )
  392 |     page.on('request', (req) => {
  393 |       if (req.method() === 'PATCH') patchRequests.push(req.url())
  394 |     })
  395 | 
> 396 |     await page.goto('/')
      |                ^ Error: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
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
  494 |     await page.goto('/')
  495 |     await page.getByText('Buy milk').click()
  496 |     const input = page.getByRole('textbox', { name: 'Edit task' })
```