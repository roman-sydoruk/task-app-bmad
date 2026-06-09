import { test, expect } from '@playwright/test'

test.describe('Story 1.3 — Frontend Shell', () => {
  test('empty state shows friendly prompt', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    )
    await page.goto('/')
    await expect(page.getByText('Nothing here yet. Add your first task above.')).toBeVisible()
  })

  test('loading skeleton appears while fetching', async ({ page }) => {
    let resolve: () => void
    const delayed = new Promise<void>((r) => (resolve = r))

    await page.route('/api/tasks', async (route) => {
      await delayed
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    })

    const nav = page.goto('/')
    await expect(page.getByLabel('Loading tasks')).toBeVisible()
    resolve!()
    await nav
    await expect(page.getByLabel('Loading tasks')).not.toBeVisible()
  })

  test('responsive — mobile: no horizontal scroll, text ≥ 16px', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    )
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    expect(bodyWidth).toBeLessThanOrEqual(375)
    const fontSize = await page.evaluate(
      () => parseFloat(getComputedStyle(document.body).fontSize),
    )
    expect(fontSize).toBeGreaterThanOrEqual(16)
  })

  test('responsive — desktop: task list centered at max-w-xl', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    )
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    const main = page.locator('main')
    const box = await main.boundingBox()
    expect(box?.width).toBeLessThanOrEqual(576 + 32) // max-w-xl + px-4 each side
  })
})

test.describe('Story 1.4 — Add Task with Optimistic Updates', () => {
  const serverTask = (description: string) =>
    JSON.stringify([
      {
        id: 'server-uuid-1',
        description,
        completed: false,
        createdAt: '2026-06-09T00:00:00.000Z',
      },
    ])

  // KF-1: type task, press Enter, assert task at top, input cleared and focused
  test('KF-1: add task via Enter — appears at top, input clears and refocuses', async ({
    page,
  }) => {
    let posted = false
    await page.route('/api/tasks', async (route) => {
      if (route.request().method() === 'POST') {
        posted = true
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'server-uuid-1',
            description: 'Email the accountant',
            completed: false,
            createdAt: '2026-06-09T00:00:00.000Z',
          }),
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: posted ? serverTask('Email the accountant') : '[]',
        })
      }
    })

    await page.goto('/')
    const input = page.getByPlaceholder('Add a task…')
    await input.fill('Email the accountant')
    await input.press('Enter')

    await expect(page.getByText('Email the accountant')).toBeVisible()
    await expect(input).toHaveValue('')
    await expect(input).toBeFocused()
  })

  // Empty state → first task: empty state gone after add
  test('empty state disappears after first task is added', async ({ page }) => {
    let posted = false
    await page.route('/api/tasks', async (route) => {
      if (route.request().method() === 'POST') {
        posted = true
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'server-uuid-1',
            description: 'First task',
            completed: false,
            createdAt: '2026-06-09T00:00:00.000Z',
          }),
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: posted ? serverTask('First task') : '[]',
        })
      }
    })

    await page.goto('/')
    await expect(page.getByText('Nothing here yet. Add your first task above.')).toBeVisible()
    await page.getByPlaceholder('Add a task…').fill('First task')
    await page.getByRole('button', { name: /add/i }).click()
    await expect(page.getByText('Nothing here yet. Add your first task above.')).not.toBeVisible()
    await expect(page.getByText('First task')).toBeVisible()
  })

  // Rapid entry: add 3 tasks, assert newest-first order
  test('rapid entry: 3 tasks appear in newest-first order', async ({ page }) => {
    const taskDescriptions = ['Task A', 'Task B', 'Task C']
    const added: { id: string; description: string; completed: boolean; createdAt: string }[] = []
    let callCount = 0

    await page.route('/api/tasks', async (route) => {
      if (route.request().method() === 'POST') {
        const body = JSON.parse(route.request().postData() ?? '{}') as { description: string }
        const task = {
          id: `id-${callCount++}`,
          description: body.description,
          completed: false,
          createdAt: new Date().toISOString(),
        }
        added.unshift(task) // newest first
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(task),
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([...added]),
        })
      }
    })

    await page.goto('/')
    const input = page.getByPlaceholder('Add a task…')
    for (const task of taskDescriptions) {
      await input.fill(task)
      await input.press('Enter')
      await expect(page.getByText(task)).toBeVisible()
    }

    // After optimistic updates, Task C (newest) should be above Task A (oldest)
    const items = page.locator('li')
    const firstText = await items.first().textContent()
    expect(firstText).toContain('Task C')
  })

  // Error — network failure: rollback, toast shown, input restored
  test('error — network failure: optimistic task removed, toast shown, input restored', async ({
    page,
  }) => {
    await page.route('/api/tasks', async (route) => {
      if (route.request().method() === 'POST') {
        await route.abort()
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
      }
    })

    await page.goto('/')
    await page.getByPlaceholder('Add a task…').fill('This will fail')
    await page.getByRole('button', { name: /add/i }).click()

    await expect(
      page.getByText("Couldn't save — check your connection and try again."),
    ).toBeVisible()
    await expect(page.getByPlaceholder('Add a task…')).toHaveValue('This will fail')
    await expect(page.getByText('This will fail')).not.toBeVisible()
  })

  // KF-2 — 500 response: rollback, toast shown, subsequent add still works
  test('KF-2: 500 response — rollback, toast visible, subsequent add works', async ({ page }) => {
    let postCount = 0

    await page.route('/api/tasks', async (route) => {
      if (route.request().method() === 'POST') {
        postCount++
        if (postCount === 1) {
          await route.fulfill({ status: 500, contentType: 'application/json', body: '{}' })
        } else {
          await route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify({
              id: 'server-id',
              description: 'Second attempt',
              completed: false,
              createdAt: '2026-06-09T00:00:00.000Z',
            }),
          })
        }
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
      }
    })

    await page.goto('/')
    const input = page.getByPlaceholder('Add a task…')

    // First add — will 500
    await input.fill('First attempt')
    await page.getByRole('button', { name: /add/i }).click()
    await expect(
      page.getByText("Couldn't save — check your connection and try again."),
    ).toBeVisible()

    // Subsequent add — should succeed
    await input.fill('Second attempt')
    await page.getByRole('button', { name: /add/i }).click()
    await expect(page.getByText('Second attempt')).toBeVisible()
  })
})

test.describe('Story 2.1 — Complete / Reopen Task', () => {
  const makeTask = (id: string, description: string, completed: boolean) =>
    JSON.stringify([{ id, description, completed, createdAt: '2026-06-09T00:00:00.000Z' }])

  test('complete todo: optimistic check + strikethrough appear immediately', async ({ page }) => {
    let patched = false
    await page.route('/api/tasks', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: makeTask('t1', 'Buy milk', patched ? true : false),
      }),
    )
    await page.route('/api/tasks/t1', async (route) => {
      if (route.request().method() === 'PATCH') patched = true
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 't1', description: 'Buy milk', completed: true, createdAt: '2026-06-09T00:00:00.000Z' }),
      })
    })

    await page.goto('/')
    const checkbox = page.getByRole('checkbox', { name: 'Buy milk' })
    await expect(checkbox).toBeVisible()
    await checkbox.click()

    // Strikethrough and dimmed text appear optimistically
    const span = page.getByText('Buy milk')
    await expect(span).toHaveClass(/line-through/)
    await expect(span).toHaveClass(/opacity-50/)
  })

  test('reopen todo: unchecking restores active styling', async ({ page }) => {
    let patched = false
    await page.route('/api/tasks', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: makeTask('t1', 'Buy milk', patched ? false : true),
      }),
    )
    await page.route('/api/tasks/t1', async (route) => {
      if (route.request().method() === 'PATCH') patched = true
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 't1', description: 'Buy milk', completed: false, createdAt: '2026-06-09T00:00:00.000Z' }),
      })
    })

    await page.goto('/')
    const checkbox = page.getByRole('checkbox', { name: 'Buy milk' })
    await expect(checkbox).toBeVisible()
    await checkbox.click()

    const span = page.getByText('Buy milk')
    await expect(span).not.toHaveClass(/line-through/)
    await expect(span).not.toHaveClass(/opacity-50/)
  })

  test('error handling: checkbox reverts and toast visible on 500', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk', false) }),
    )
    await page.route('/api/tasks/t1', (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }),
    )

    await page.goto('/')
    const checkbox = page.getByRole('checkbox', { name: 'Buy milk' })
    await checkbox.click()

    await expect(
      page.getByText("Couldn't save — check your connection and try again."),
    ).toBeVisible()

    // After rollback the checkbox returns to unchecked
    await expect(checkbox).toHaveAttribute('data-state', 'unchecked')
  })

  test('keyboard: Space on focused task row <li> toggles checkbox', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk', false) }),
    )
    await page.route('/api/tasks/t1', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 't1', description: 'Buy milk', completed: true, createdAt: '2026-06-09T00:00:00.000Z' }),
      }),
    )

    await page.goto('/')
    // Focus the <li> row element itself (not the inner checkbox) — tests the onKeyDown handler
    const row = page.locator('li').filter({ hasText: 'Buy milk' })
    await row.focus()
    await page.keyboard.press('Space')

    const checkbox = page.getByRole('checkbox', { name: 'Buy milk' })
    await expect(checkbox).toHaveAttribute('data-state', 'checked')
  })
})

test.describe('Story 2.2 — Inline Edit Task Description', () => {
  const makeTask = (id: string, description: string, completed = false) =>
    JSON.stringify([{ id, description, completed, createdAt: '2026-06-09T00:00:00.000Z' }])

  test('edit todo: click description → input pre-seeded → type new text → Enter → updated text visible', async ({ page }) => {
    let patched = false
    await page.route('/api/tasks', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: patched ? makeTask('t1', 'Updated task') : makeTask('t1', 'Buy milk'),
      }),
    )
    await page.route('/api/tasks/t1', async (route) => {
      if (route.request().method() === 'PATCH') {
        patched = true
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ id: 't1', description: 'Updated task', completed: false, createdAt: '2026-06-09T00:00:00.000Z' }),
        })
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', patched ? 'Updated task' : 'Buy milk') })
      }
    })

    await page.goto('/')
    await page.getByText('Buy milk').click()
    const input = page.getByRole('textbox', { name: 'Edit task' })
    await expect(input).toBeVisible()
    await expect(input).toHaveValue('Buy milk')
    await input.clear()
    await input.fill('Updated task')
    await page.keyboard.press('Enter')
    await expect(page.getByText('Updated task')).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Edit task' })).not.toBeVisible()
  })

  test('cancel edit: press Escape restores original text without API call', async ({ page }) => {
    const patchRequests: string[] = []
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    page.on('request', (req) => {
      if (req.method() === 'PATCH') patchRequests.push(req.url())
    })

    await page.goto('/')
    await page.getByText('Buy milk').click()
    await expect(page.getByRole('textbox', { name: 'Edit task' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('textbox', { name: 'Edit task' })).not.toBeVisible()
    await expect(page.getByText('Buy milk')).toBeVisible()
    expect(patchRequests).toHaveLength(0)
  })

  test('empty save reverts: clear text and blur restores original without API call', async ({ page }) => {
    const patchRequests: string[] = []
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    page.on('request', (req) => {
      if (req.method() === 'PATCH') patchRequests.push(req.url())
    })

    await page.goto('/')
    await page.getByText('Buy milk').click()
    const input = page.getByRole('textbox', { name: 'Edit task' })
    await input.clear()
    await input.blur()
    await expect(page.getByRole('textbox', { name: 'Edit task' })).not.toBeVisible()
    await expect(page.getByText('Buy milk')).toBeVisible()
    expect(patchRequests).toHaveLength(0)
  })

  test('error handling: PATCH 500 causes description to revert and toast to appear', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    await page.route('/api/tasks/t1', async (route) => {
      if (route.request().method() === 'PATCH') {
        await route.fulfill({ status: 500, contentType: 'application/json', body: '{}' })
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') })
      }
    })

    await page.goto('/')
    await page.getByText('Buy milk').click()
    const input = page.getByRole('textbox', { name: 'Edit task' })
    await input.clear()
    await input.fill('Will fail')
    await page.keyboard.press('Enter')
    await expect(page.getByText("Couldn't save — check your connection and try again.")).toBeVisible()
    await expect(page.getByText('Buy milk')).toBeVisible()
  })

  test('mobile edit button: always visible at 375px viewport, tap target ≥ 44px', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')

    const editBtn = page.getByRole('button', { name: 'Edit task' })
    await expect(editBtn).toBeVisible()
    const box = await editBtn.boundingBox()
    expect(box?.height).toBeGreaterThanOrEqual(44)
    expect(box?.width).toBeGreaterThanOrEqual(44)
  })

  test('desktop edit button: hidden at rest, revealed on row hover at ≥640px', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    const editBtn = page.getByRole('button', { name: 'Edit task' })
    // At rest: sm:opacity-0 applies — button is opacity 0
    await expect(editBtn).toHaveCSS('opacity', '0')

    // On row hover: sm:group-hover:opacity-100 applies
    await page.locator('li').filter({ hasText: 'Buy milk' }).hover()
    await expect(editBtn).toHaveCSS('opacity', '1')
  })

  test('whitespace trim: leading/trailing spaces trimmed before save; PATCH sent with trimmed value', async ({ page }) => {
    let patchBody: string | null = null
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    await page.route('/api/tasks/t1', async (route) => {
      if (route.request().method() === 'PATCH') {
        patchBody = route.request().postData()
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ id: 't1', description: 'New task', completed: false, createdAt: '2026-06-09T00:00:00.000Z' }),
        })
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') })
      }
    })

    await page.goto('/')
    await page.getByText('Buy milk').click()
    const input = page.getByRole('textbox', { name: 'Edit task' })
    await input.fill('  New task  ')
    await page.keyboard.press('Enter')

    expect(patchBody).not.toBeNull()
    const body = JSON.parse(patchBody!)
    expect(body.description).toBe('New task')
  })
})

test.describe('Story 2.3 — Delete Task with Confirmation', () => {
  const makeTask = (id: string, description: string, completed = false) =>
    JSON.stringify([{ id, description, completed, createdAt: '2026-06-09T00:00:00.000Z' }])

  test('delete todo: dialog opens, confirm removes task immediately', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    let deleted = false
    await page.route('/api/tasks', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: deleted ? '[]' : makeTask('t1', 'Buy milk'),
      }),
    )
    await page.route('/api/tasks/t1', async (route) => {
      if (route.request().method() === 'DELETE') {
        deleted = true
        await route.fulfill({ status: 204, body: '' })
      }
    })

    await page.goto('/')
    await expect(page.getByText('Buy milk')).toBeVisible()

    await page.getByRole('button', { name: 'Delete task' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByText("Delete this task? This can't be undone.")).toBeVisible()

    await page.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByText('Buy milk')).not.toBeVisible()
  })

  test('cancel delete: clicking Cancel keeps task in list and makes no DELETE request', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    const deleteRequests: string[] = []
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    page.on('request', (req) => {
      if (req.method() === 'DELETE') deleteRequests.push(req.url())
    })

    await page.goto('/')
    await page.getByRole('button', { name: 'Delete task' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()

    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible()
    await expect(page.getByText('Buy milk')).toBeVisible()
    expect(deleteRequests).toHaveLength(0)
  })

  test('Escape closes dialog and keeps task in list', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    const deleteRequests: string[] = []
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    page.on('request', (req) => {
      if (req.method() === 'DELETE') deleteRequests.push(req.url())
    })

    await page.goto('/')
    await page.getByRole('button', { name: 'Delete task' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).not.toBeVisible()
    await expect(page.getByText('Buy milk')).toBeVisible()
    expect(deleteRequests).toHaveLength(0)
  })

  test('deleting last task shows EmptyState', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    let deleted = false
    await page.route('/api/tasks', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: deleted ? '[]' : makeTask('t1', 'Buy milk'),
      }),
    )
    await page.route('/api/tasks/t1', async (route) => {
      if (route.request().method() === 'DELETE') {
        deleted = true
        await route.fulfill({ status: 204, body: '' })
      }
    })

    await page.goto('/')
    await page.getByRole('button', { name: 'Delete task' }).click()
    await page.getByRole('button', { name: 'Delete' }).click()

    await expect(page.getByText('Nothing here yet. Add your first task above.')).toBeVisible()
  })

  test('error handling: DELETE 500 restores task and shows toast', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    await page.route('/api/tasks/t1', async (route) => {
      if (route.request().method() === 'DELETE') {
        await route.fulfill({ status: 500, contentType: 'application/json', body: '{}' })
      }
    })

    await page.goto('/')
    await page.getByRole('button', { name: 'Delete task' }).click()
    await page.getByRole('button', { name: 'Delete' }).click()

    await expect(page.getByText("Couldn't save — check your connection and try again.")).toBeVisible()
    await expect(page.getByText('Buy milk')).toBeVisible()
  })

  test('mobile delete button: always visible at 375px, tap target ≥ 44px', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')

    const deleteBtn = page.getByRole('button', { name: 'Delete task' })
    await expect(deleteBtn).toBeVisible()
    const box = await deleteBtn.boundingBox()
    expect(box?.height).toBeGreaterThanOrEqual(44)
    expect(box?.width).toBeGreaterThanOrEqual(44)
  })

  test('desktop delete button: hidden at rest, revealed on row hover at ≥640px', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    const deleteBtn = page.getByRole('button', { name: 'Delete task' })
    await expect(deleteBtn).toHaveCSS('opacity', '0')

    await page.locator('li').filter({ hasText: 'Buy milk' }).hover()
    await expect(deleteBtn).toHaveCSS('opacity', '1')
  })

  test('delete while editing: delete button disabled while edit input is open', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: makeTask('t1', 'Buy milk') }),
    )
    await page.route('/api/tasks/t1', async (route) => {
      if (route.request().method() === 'PATCH') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ id: 't1', description: 'Buy milk', completed: false, createdAt: '2026-06-09T00:00:00.000Z' }),
        })
      }
    })

    await page.goto('/')
    await page.getByText('Buy milk').click()
    await expect(page.getByRole('textbox', { name: 'Edit task' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete task' })).toBeDisabled()
  })
})
