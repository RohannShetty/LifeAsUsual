import { expect, test } from '@playwright/test';

test.describe('UI language pilot', () => {
  test('defaults to English (India) with matching document and Open Graph locale', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-IN');
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_IN');
  });

  test('Hindi selection updates mobile navigation, accessibility labels and persists across reloads', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('#open-settings-btn').click();
    await page.locator('#locale-select').selectOption('hi-IN');

    await expect(page.locator('html')).toHaveAttribute('lang', 'hi-IN');
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'hi_IN');
    await expect(page.locator('.bottom-nav-container [data-locale-key="navChapters"]')).toHaveText('अध्याय');
    await expect(page.locator('#open-settings-btn')).toHaveAttribute('aria-label', 'पठन सेटिंग');
    await expect(page.locator('[data-locale-key="settingsLanguageNote"]')).toContainText('लेख की सामग्री अंग्रेज़ी में रहेगी');
    await expect(page.locator('#locale-select')).toHaveValue('hi-IN');

    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('htlb_settings_v1') || '{}'));
    expect(saved.locale).toBe('hi-IN');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi-IN');
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'hi_IN');
    await expect(page.locator('.bottom-nav-container [data-locale-key="navChapters"]')).toHaveText('अध्याय');
  });

  test('Marathi selection updates navigation and persists as a pilot locale', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('#open-settings-btn').click();
    await page.locator('#locale-select').selectOption('mr-IN');

    await expect(page.locator('html')).toHaveAttribute('lang', 'mr-IN');
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'mr_IN');
    await expect(page.locator('.bottom-nav-container [data-locale-key="navChapters"]')).toHaveText('प्रकरणे');
    await expect(page.locator('#locale-select')).toHaveValue('mr-IN');
    await expect(page.locator('[data-locale-key="settingsLanguageNote"]')).toContainText('लेखांचा मजकूर इंग्रजीत राहील');
  });

  test('an unsupported saved locale safely falls back to en-IN', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('htlb_settings_v1', JSON.stringify({ locale: 'xx-IN', theme: 'dark' }));
    });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-IN');
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_IN');
    await expect(page.locator('.bottom-nav-container [data-locale-key="navChapters"]')).toHaveText('Chapters');
  });
});
