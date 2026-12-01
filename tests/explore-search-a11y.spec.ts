import { expect, test } from '@playwright/test';

// P4.3 keyboard + screen-reader acceptance for explore search.
test.describe('explore search keyboard and live-region acceptance', () => {
  test('keyboard-only search filters results and announces the count', async ({ page }) => {
    await page.goto('/explore/');
    const search = page.getByLabel('Search tips');
    await expect(search).toBeVisible();
    // Keyboard reachability: the search box is in the tab order.
    await page.keyboard.press('Tab');
    let focused = await page.evaluate(() => document.activeElement?.id);
    let tabs = 0;
    while (focused !== 'explore-search' && tabs < 40) {
      await page.keyboard.press('Tab');
      focused = await page.evaluate(() => document.activeElement?.id);
      tabs += 1;
    }
    expect(focused).toBe('explore-search');
    const count = page.locator('#results-count');
    await expect(count).toHaveAttribute('aria-live', 'polite');
    await expect(count).toHaveAttribute('role', 'status');
    await search.fill('sleep');
    await expect(count).toContainText(/Showing \d+ of \d+ tips/);
    await expect.poll(async () => count.textContent(), { timeout: 10000 }).not.toContain('Showing 765 of 765 tips');
    // Gibberish query shows the empty state with a keyboard-operable reset.
    await search.fill('zzzqqqzzz');
    await expect(page.locator('#explore-empty-state')).toBeVisible({ timeout: 10000 });
    const reset = page.locator('#empty-reset-btn');
    await reset.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#explore-empty-state')).toBeHidden();
    await expect(count).toContainText('Showing 765 of 765 tips');
  });
});
