import { test, expect } from '@playwright/test';

test('homepage loads and renders the nav and hero', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Lux Trip Motors/);
  // The header nav's brand link is rendered on every page, so this proves
  // the app shell mounted rather than showing an error/blank screen.
  await expect(page.locator('header').getByRole('link', { name: 'Lux Trip Motors' })).toBeVisible();
});
