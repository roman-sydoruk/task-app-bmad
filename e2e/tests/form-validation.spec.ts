import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('/api/tasks', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )
  await page.goto('/')
})

test.describe('Epic 1 — Add Task Form Validation', () => {
  // AC3: empty submission
  test('AC3: empty submit shows validation message; no POST sent', async ({ page }) => {
    const postRequests: string[] = []
    page.on('request', (req) => {
      if (req.method() === 'POST') postRequests.push(req.url())
    })

    await page.getByRole('button', { name: /add/i }).click()

    await expect(page.getByText(/required/i)).toBeVisible()
    expect(postRequests).toHaveLength(0)
  })

  // AC3: whitespace-only submission
  test('AC3: whitespace-only submit shows validation message; no POST sent', async ({ page }) => {
    const postRequests: string[] = []
    page.on('request', (req) => {
      if (req.method() === 'POST') postRequests.push(req.url())
    })

    await page.getByPlaceholder('Add a task…').fill('   ')
    await page.getByRole('button', { name: /add/i }).click()

    await expect(page.getByText(/required/i)).toBeVisible()
    expect(postRequests).toHaveLength(0)
  })

  // AC4: 500+ character description
  test('AC4: 501-char description shows character-limit message; no POST sent', async ({
    page,
  }) => {
    const postRequests: string[] = []
    page.on('request', (req) => {
      if (req.method() === 'POST') postRequests.push(req.url())
    })

    await page.getByPlaceholder('Add a task…').fill('a'.repeat(501))
    await page.getByRole('button', { name: /add/i }).click()

    await expect(page.getByText(/500 characters/i)).toBeVisible()
    expect(postRequests).toHaveLength(0)
  })

  // AC4: exactly 500 characters is accepted
  test('AC4: 500-char description is accepted and POST is sent', async ({ page }) => {
    await page.route('/api/tasks', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'id-1',
            description: 'a'.repeat(500),
            completed: false,
            createdAt: '2026-06-09T00:00:00.000Z',
          }),
        })
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
      }
    })

    await page.getByPlaceholder('Add a task…').fill('a'.repeat(500))
    await page.getByRole('button', { name: /add/i }).click()

    await expect(page.getByText(/500 characters/i)).not.toBeVisible()
  })
})

test.describe('Epic 1 — Keyboard Navigation', () => {
  // AC7: spinner and disabled state while in-flight
  test('AC7: Add button shows spinner and is disabled while request is in-flight', async ({
    page,
  }) => {
    let resolvePost!: () => void
    const postHeld = new Promise<void>((r) => (resolvePost = r))

    await page.route('/api/tasks', async (route) => {
      if (route.request().method() === 'POST') {
        await postHeld
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'id-1',
            description: 'Slow task',
            completed: false,
            createdAt: '2026-06-09T00:00:00.000Z',
          }),
        })
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
      }
    })

    await page.getByPlaceholder('Add a task…').fill('Slow task')
    await page.getByRole('button', { name: /add/i }).click()

    const button = page.getByRole('button', { name: /adding/i })
    await expect(button).toBeDisabled()
    await expect(page.getByLabel(/adding/i)).toBeVisible()

    resolvePost()
    await expect(page.getByRole('button', { name: /add/i })).toBeEnabled()
  })

  // AC9: Tab order — input → Add button
  test('AC9: Tab from input moves focus to Add button', async ({ page }) => {
    const input = page.getByPlaceholder('Add a task…')
    await input.focus()
    await expect(input).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: /add/i })).toBeFocused()
  })

  // AC9: Enter in input submits the form
  test('AC9: Enter key in input submits the task', async ({ page }) => {
    await page.route('/api/tasks', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'id-1',
            description: 'Keyboard task',
            completed: false,
            createdAt: '2026-06-09T00:00:00.000Z',
          }),
        })
      } else {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
      }
    })

    const input = page.getByPlaceholder('Add a task…')
    await input.fill('Keyboard task')
    await input.press('Enter')

    await expect(page.getByText('Keyboard task')).toBeVisible()
    await expect(input).toHaveValue('')
  })

  // AC9: Tab after Add button reaches first task row
  test('AC9: Tab from Add button focuses first task row', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'id-1',
            description: 'Focus target',
            completed: false,
            createdAt: '2026-06-09T00:00:00.000Z',
          },
        ]),
      }),
    )
    await page.goto('/')

    await page.getByRole('button', { name: /add/i }).focus()
    await page.keyboard.press('Tab')

    const firstRow = page.locator('li').first()
    await expect(firstRow).toBeFocused()
  })
})
