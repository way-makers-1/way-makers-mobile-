import { test, expect } from "@playwright/test";
import { injectAxe, checkA11y } from "axe-playwright";

test.describe("WCAG 2.1 Accessibility Audits", () => {
  test("should verify Login page accessibility compliance", async ({ page }) => {
    await page.goto("/login");
    // Enable High Contrast mode by clicking the toggle
    await page.click("button:has-text('High Contrast')");
    await page.waitForTimeout(500); // Allow styles to re-compute
    await injectAxe(page);

    // Run accessibility compliance check
    await checkA11y(page, undefined, {
      axeOptions: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa"],
        },
      },
      detailedReport: true,
    });
  });

  test("should verify Dashboard shell accessibility compliance", async ({ page }) => {
    // Sign in first
    await page.goto("/login");
    await page.fill("#email", "ahmedibrahimnmr@gmail.com");
    await page.fill("#password", "admin1234");
    await page.click("button[type='submit']");
    await expect(page.locator("nav, .wm-card").first()).toBeVisible({ timeout: 15000 });

    await page.evaluate(() => {
      document.documentElement.classList.add("wm-theme-contrast");
    });
    await page.waitForTimeout(500); // Allow styles to re-compute

    await injectAxe(page);
    await checkA11y(page, undefined, {
      axeOptions: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa"],
        },
      },
      detailedReport: true,
    });
  });
});
