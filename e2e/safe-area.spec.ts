import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

/** Height of Android's navigation bar, as Capacitor reports it with edge-to-edge (ADR-0023). */
const NAV_BAR = 48;

async function withNavigationBar(page: Page): Promise<void> {
  await page.addInitScript((px) => {
    document.addEventListener('DOMContentLoaded', () =>
      document.documentElement.style.setProperty('--safe-area-inset-bottom', `${px}px`),
    );
  }, NAV_BAR);
  await page.setViewportSize({ width: 400, height: 500 });
}

const bottomOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).last().boundingBox();
  return box!.y + box!.height;
};

test('keeps the add button above the navigation bar', async ({ page }) => {
  await withNavigationBar(page);
  await page.goto('/');
  expect(await bottomOf(page, 'ion-fab-button')).toBeLessThanOrEqual(500 - NAV_BAR);
});

test('scrolls the end of a page above the navigation bar', async ({ page }) => {
  await withNavigationBar(page);
  await page.goto('/settings');
  await page
    .locator('app-settings ion-content')
    .evaluate((el) => (el as HTMLElement & { scrollToBottom(ms: number): Promise<void> }).scrollToBottom(0));
  await expect.poll(() => bottomOf(page, 'app-settings ion-item')).toBeLessThanOrEqual(500 - NAV_BAR);
});
