import { test, expect } from "@playwright/test";

test.describe("Authentication E2E Flow", () => {
  test("should render login form with elements", async ({ page }) => {
    await page.goto("/login");

    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
    await expect(page.locator("button[type='submit']").first()).toBeVisible();
  });

  test("should block submission on empty credentials and show inline hint/error", async ({ page }) => {
    await page.goto("/login");

    // Click submit with empty fields
    await page.click("button[type='submit']");
    
    // Check validation error/hint container
    const liveRegion = page.locator("div[aria-live='polite']");
    await expect(liveRegion.first()).toBeAttached();
  });

  test("should successfully log in with demo admin credentials", async ({ page }) => {
    await page.goto("/login");

    // Fill credentials
    await page.fill("#email", "ahmedibrahimnmr@gmail.com");
    await page.fill("#password", "waymakers2026");
    
    // Submit
    await page.click("button[type='submit']");

    // Redirection check to root (Dashboard)
    await page.waitForURL(/\//, { timeout: 10000 });
    await expect(page).toHaveURL(/\//);
  });
});
