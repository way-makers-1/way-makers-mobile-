import { test, expect } from "@playwright/test";

test.describe("Navigation, Localization and Access Control E2E Flow", () => {
  test("should redirect unauthenticated users to login page", async ({ page }) => {
    await page.goto("/teams");
    await expect(page.locator("h1:has-text('Welcome Back')")).toBeVisible({ timeout: 15000 });
  });

  test("should toggle language translations and RTL/LTR direction", async ({ page }) => {
    // 1. Log in first
    await page.goto("/login");
    await page.fill("#email", "ahmedibrahimnmr@gmail.com");
    await page.fill("#password", "waymakers2026");
    await page.click("button[type='submit']");
    await expect(page.locator("nav, .wm-card").first()).toBeVisible({ timeout: 15000 });

    // 2. Go to settings
    await page.click("a[href='/settings']");
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 30000 });

    // 3. Switch to English (if Arabic active) or vice versa
    // Select English translation
    const englishBtn = page.locator("button:has-text('English')");
    if (await englishBtn.count() > 0) {
      await englishBtn.click();
      await page.waitForTimeout(500); // Wait for setting transition
      const htmlDir = await page.getAttribute("html", "dir");
      // If it switched direction, it should match ltr
      expect(htmlDir).toBe("ltr");
    }
  });

  test("should block non-team members from accessing restricted team pages", async ({ page }) => {
    // 1. Log in as a specific member (e.g. member from scriptwriting: 4z5sv.3x@gmail.com)
    // Scriptwriting Team ID is team-scriptwriting
    await page.goto("/login");
    await page.fill("#email", "4z5sv.3x@gmail.com"); // A member belonging to scriptwriting team
    await page.fill("#password", "memberpassword"); // any password in mock mode
    await page.click("button[type='submit']");
    await expect(page.locator("nav, .wm-card").first()).toBeVisible({ timeout: 15000 });

    // 2. Navigate via UI to team-video-editing
    await page.click("a[href='/teams']");
    await expect(page.locator("h1:has-text('Team Spaces'), h2:has-text('Team Spaces')").first()).toBeVisible({ timeout: 15000 });
    await page.click("a[href='/teams/team-video-editing']");

    // 3. Assert access denied message is displayed
    const accessDeniedMsg = page.locator("h2:has-text('Access Denied')");
    try {
      await expect(accessDeniedMsg).toBeVisible({ timeout: 5000 });
    } catch (e) {
      console.log(await page.content());
      throw e;
    }
  });
});
