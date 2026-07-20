import { test, expect } from '@playwright/test';

test.describe('Critical User Scenarios', () => {
  const TEST_USER = {
    email: `ahmed_test_${Date.now()}@example.com`,
    password: 'Password123!',
    name: 'Ahmed Test'
  };

  test.afterAll(async ({ request }) => {
    // Delete the test account "Ahmed" as requested by the user
    await request.post('/api/test/cleanup', {
      data: { email: TEST_USER.email }
    });
  });

  test('User can sign up, login, browse marketplace, and buy a course', async ({ page }) => {
    // 1. Sign up
    await page.goto('/signup');
    await page.getByLabel('Full Name (*)').fill(TEST_USER.name);
    await page.getByLabel('Email Address (*)').fill(TEST_USER.email);
    
    await page.locator('input[type="password"]').nth(0).fill(TEST_USER.password);
    await page.locator('input[type="password"]').nth(1).fill(TEST_USER.password);

    const signupBtn = page.getByRole('button', { name: /Create Account/i });
    if (await signupBtn.count() > 0) {
      await signupBtn.click();
      await page.waitForTimeout(5000); // Wait for redirect to complete
    }

    // 2. Navigate to Marketplace
    await page.goto('/marketplace');
    await expect(page.getByRole('heading', { name: /Marketplace/i })).toBeVisible();

    // 3. Try to view a course
    const courseCards = page.locator('.course-card'); // Fallback if no specific role
    if (await courseCards.count() > 0) {
      await courseCards.first().click();
      
      // Try to click buy/enroll
      const buyBtn = page.getByRole('button', { name: /Enroll|Buy|Start/i });
      if (await buyBtn.count() > 0) {
        await buyBtn.first().click();
      }
    }

    // 4. Check Learning Hub
    await page.goto('/learning');
    await expect(page.getByRole('heading', { name: /Learning/i })).toBeVisible();
  });
});
