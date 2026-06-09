import { test, expect } from '@playwright/test';

test.describe('Security', () => {
  test('XSS payload in task description renders as text node', async ({ page }) => {
    const xss = '<script>alert(1)</script>';

    await page.goto('/');

    const input = page.getByPlaceholder(/add.*task/i);
    await input.fill(xss);
    await input.press('Enter');

    const taskText = page.getByText(xss, { exact: true });
    await expect(taskText).toBeVisible();

    const text = await taskText.innerText();
    expect(text).toBe(xss);

    // Verify raw string is in the DOM as text, not injected as HTML
    expect(text).toContain('<script>');
  });
});
