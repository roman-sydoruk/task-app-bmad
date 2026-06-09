import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const SEED_PREFIX = 'A11y seed'

// P2: worker-specific prefix prevents parallel workers from deleting each other's seed tasks
function seedPrefix(workerIndex: number) {
  return `${SEED_PREFIX} w${workerIndex}`
}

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
  test.afterEach(async ({ request }, testInfo) => {
    const prefix = seedPrefix(testInfo.workerIndex)
    const res = await request.get('/api/tasks')
    if (!res.ok) return // P1: skip cleanup on server error rather than crashing
    const tasks: Array<{ id: string; description: string }> = await res.json()
    await Promise.allSettled( // P4: don't throw if individual deletes fail
      tasks
        .filter(t => t.description.startsWith(prefix))
        .map(t => request.delete(`/api/tasks/${t.id}`)),
    )
  })

  test('empty state: zero critical/serious axe violations', async ({ page }) => {
    // page.route intercepts all matching requests for the page context (not consumed after one use)
    await page.route('**/api/tasks', route =>
      route.fulfill({ body: '[]', contentType: 'application/json' }),
    )
    await page.goto('/')
    await expect(page.getByText('Nothing here yet.')).toBeVisible()
    axeCheck(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze())
  })

  // P7: add form interactive state (was missing from original spec coverage)
  test('add form (input active): zero critical/serious axe violations', async ({ page }) => {
    await page.route('**/api/tasks', route =>
      route.fulfill({ body: '[]', contentType: 'application/json' }),
    )
    await page.goto('/')
    await page.getByRole('textbox', { name: 'Task description' }).fill('New task')
    axeCheck(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze())
  })

  test('loaded state (3 tasks): zero critical/serious axe violations', async ({
    page,
    request,
  }, testInfo) => {
    const prefix = seedPrefix(testInfo.workerIndex)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (let i = 1; i <= 3; i++) {
      await request.post('/api/tasks', {
        data: { description: `${prefix} task ${i}` },
      })
    }
    await page.goto('/')
    await expect(page.getByText(`${prefix} task 1`)).toBeVisible()
    axeCheck(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze())
  })

  test('inline edit open: zero critical/serious axe violations', async ({
    page,
    request,
  }, testInfo) => {
    const prefix = seedPrefix(testInfo.workerIndex)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await request.post('/api/tasks', {
      data: { description: `${prefix} edit task` },
    })
    await page.goto('/')
    await page.getByText(`${prefix} edit task`).click()
    const editInput = page.getByRole('textbox', { name: 'Edit task' })
    await expect(editInput).toBeVisible()
    await expect(editInput).toBeFocused() // P6: confirm focus settled before axe runs
    axeCheck(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze())
  })

  test('delete dialog open: zero critical/serious axe violations', async ({
    page,
    request,
  }, testInfo) => {
    const prefix = seedPrefix(testInfo.workerIndex)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await request.post('/api/tasks', {
      data: { description: `${prefix} delete task` },
    })
    await page.goto('/')
    await expect(page.getByText(`${prefix} delete task`)).toBeVisible()
    await page
      .getByRole('listitem')
      .filter({ hasText: `${prefix} delete task` })
      .getByLabel('Delete task', { exact: true })
      .click()
    await expect(page.getByRole('dialog')).toBeVisible()
    axeCheck(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze())
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible() // P5: wait for dialog close before afterEach cleanup
  })

  // P12: dark mode axe pass — app uses class-based dark mode (.dark on <html>)
  test('dark mode — loaded state: zero critical/serious axe violations', async ({
    page,
    request,
  }, testInfo) => {
    const prefix = seedPrefix(testInfo.workerIndex)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (let i = 1; i <= 3; i++) {
      await request.post('/api/tasks', {
        data: { description: `${prefix} dark task ${i}` },
      })
    }
    await page.goto('/')
    await page.evaluate(() => document.documentElement.classList.add('dark'))
    await expect(page.getByText(`${prefix} dark task 1`)).toBeVisible()
    axeCheck(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze())
  })
})
