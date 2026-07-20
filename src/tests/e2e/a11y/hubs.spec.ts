import { test } from '@playwright/test';
import { injectAxe, checkA11y } from 'axe-playwright';

test.describe('Accessibility Audits', () => {
  const hubs = [
    { name: 'Home', url: '/' },
    { name: 'Marketplace', url: '/marketplace' },
    { name: 'Learning', url: '/learning' },
    { name: 'Tasks', url: '/tasks' },
    { name: 'Teams', url: '/teams' },
    { name: 'Admin', url: '/admin' }
  ];

  for (const hub of hubs) {
    test(`Should not have any automatically detectable accessibility issues on ${hub.name}`, async ({ page }) => {
      // Mock mode handles auto-login on standard page visits.
      await page.goto(hub.url);
      
      // Wait for content to load
      await page.waitForLoadState('networkidle');

      await injectAxe(page);
      await checkA11y(page, undefined, {
        axeOptions: {
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
          }
        },
        detailedReport: true,
        detailedReportOptions: { html: true }
      });
    });
  }
});
