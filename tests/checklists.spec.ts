import { test, expect } from '@playwright/test';

test.describe('checklist pages', () => {
  test('the checklist index is reachable and honest when nothing is approved', async ({ page }) => {
    await page.goto('/checklists/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/checklists/i);
    // The registry is intentionally empty; the page must say so rather than show
    // unapproved instructions.
    await expect(page.getByRole('heading', { name: /no checklists are published yet/i })).toBeVisible();
    await expect(page.getByText(/independent, qualified human reviewer/i)).toBeVisible();
    await expect(page.getByText(/pending independent qualified review/i)).toBeVisible();
  });

  test('the checklist index links to the step-by-step help that exists', async ({ page }) => {
    await page.goto('/checklists/');
    const fraud = page.getByRole('link', { name: /financial cyber-fraud reporting guide/i });
    await expect(fraud).toHaveAttribute('href', /report-financial-cyber-fraud/);
  });

  test('no unapproved checklist detail route is generated', async ({ request }) => {
    // Since no record is approved, getStaticPaths emits nothing, so a random id 404s.
    const response = await request.get('/checklists/synthetic-checklist/');
    expect(response.status()).toBe(404);
  });
});
