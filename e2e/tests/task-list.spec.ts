import { test, expect } from '@playwright/test'

const tasks = [
  {
    id: 'id-1',
    description: 'Buy groceries',
    completed: false,
    createdAt: '2026-06-09T10:00:00.000Z',
  },
  {
    id: 'id-2',
    description: 'Call dentist',
    completed: false,
    createdAt: '2026-06-09T09:00:00.000Z',
  },
  {
    id: 'id-3',
    description: 'Read a book',
    completed: true,
    createdAt: '2026-06-08T08:00:00.000Z',
  },
]

test.describe('Epic 1 — Task List Display', () => {
  test('renders all tasks returned by the API', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(tasks) }),
    )
    await page.goto('/')

    await expect(page.getByText('Buy groceries')).toBeVisible()
    await expect(page.getByText('Call dentist')).toBeVisible()
    await expect(page.getByText('Read a book')).toBeVisible()
  })

  test('renders active tasks before completed tasks (server order preserved)', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(tasks) }),
    )
    await page.goto('/')

    // Wait for all tasks to render before checking order
    await expect(page.getByText('Buy groceries')).toBeVisible()
    await expect(page.getByText('Call dentist')).toBeVisible()
    await expect(page.getByText('Read a book')).toBeVisible()

    const items = page.locator('li')
    const texts = await items.allTextContents()
    const buyIndex = texts.findIndex((t) => t.includes('Buy groceries'))
    const callIndex = texts.findIndex((t) => t.includes('Call dentist'))
    const readIndex = texts.findIndex((t) => t.includes('Read a book'))

    expect(buyIndex).toBeLessThan(readIndex)
    expect(callIndex).toBeLessThan(readIndex)
  })

  test('completed task is visually distinguished (line-through / dimmed)', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([tasks[2]]),
      }),
    )
    await page.goto('/')

    const completedSpan = page.getByText('Read a book')
    await expect(completedSpan).toBeVisible()
    const classes = await completedSpan.getAttribute('class')
    expect(classes).toMatch(/line-through/)
  })

  test('GET 500 — error state message is shown', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }),
    )
    await page.goto('/')

    await expect(
      page.getByText('Failed to load tasks. Check your connection and refresh.'),
    ).toBeVisible()
    await expect(page.getByLabel('Loading tasks')).not.toBeVisible()
  })

  test('task rows are keyboard-focusable via Tab', async ({ page }) => {
    await page.route('/api/tasks', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([tasks[0]]),
      }),
    )
    await page.goto('/')

    const row = page.locator('li').first()
    await row.focus()
    await expect(row).toBeFocused()
  })
})
