import { test, expect } from '@playwright/test'

// Seed 50 tasks before the tests, clean them up after.
// request fixture is worker-scoped; beforeAll/afterAll have access.
test.beforeAll(async ({ request }) => {
  const results = await Promise.all(
    Array.from({ length: 50 }, (_, i) =>
      request.post('/api/tasks', { data: { description: `Perf seed task ${i + 1}` } }),
    ),
  )
  for (const res of results) {
    if (!res.ok()) throw new Error(`Seed failed: ${res.status()} ${await res.text()}`)
  }
})

test.afterAll(async ({ request }) => {
  const res = await request.get('/api/tasks')
  const tasks: Array<{ id: string; description: string }> = await res.json()
  await Promise.all(
    tasks
      .filter((t) => t.description.startsWith('Perf seed'))
      .map((t) => request.delete(`/api/tasks/${t.id}`)),
  )
})

test('TTI with 50 tasks < 2s', async ({ page }) => {
  const start = Date.now()
  await page.goto('/')
  // Wait for a known seeded task — confirms data loaded, not just the loading skeleton
  await expect(page.getByText('Perf seed task 1')).toBeVisible()
  const elapsed = Date.now() - start

  expect(elapsed).toBeLessThan(2000)
})

test('optimistic add renders < 100ms with 2s API delay', async ({ page }) => {
  // Delay POST to isolate the optimistic update timing from actual server response
  await page.route('/api/tasks', async (route) => {
    if (route.request().method() === 'POST') {
      await new Promise<void>((r) => setTimeout(r, 2000))
      await route.continue()
    } else {
      await route.continue()
    }
  })

  await page.goto('/')
  // Wait for seeded data to confirm the list is settled before timing the add
  await expect(page.getByText('Perf seed task 1')).toBeVisible()

  await page.getByPlaceholder('Add a task…').fill('Optimistic perf task')

  // Capture start time in the browser context (performance.now() per AC3)
  await page.evaluate(() => { ;(window as any).__perfStart = performance.now() })
  await page.keyboard.press('Enter')
  // Task should appear immediately in the DOM via optimistic update (API still pending)
  await expect(page.getByText('Optimistic perf task')).toBeVisible()
  const elapsed = await page.evaluate(() => performance.now() - (window as any).__perfStart)

  expect(elapsed).toBeLessThan(100)
})
