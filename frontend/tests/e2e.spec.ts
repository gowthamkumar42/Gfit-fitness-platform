import { test, expect } from '@playwright/test';

test.describe('GFit E2E User Journey (Track 6)', () => {
  test('should load landing page correctly', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await expect(page).toHaveTitle(/GFit/);
  });

  test('should navigate to login page', async ({ page }) => {
    await page.goto('http://localhost:3000/auth/login');
    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput).toBeVisible();
  });

  test('should render workout dashboard and report page', async ({ page }) => {
    await page.goto('http://localhost:3000/dashboard/progress');
    const reportHeader = page.locator('h1:has-text("REPORT")');
    await expect(reportHeader).toBeVisible();
  });
});
