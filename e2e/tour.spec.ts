import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

// A new install: the tour has never started.
test.use({ storageState: { cookies: [], origins: [] } });

const tip = (page: Page) => page.getByTestId('tour-tip');
const cardNames = (page: Page) => page.getByTestId('card-item').locator('h2');

test('shows every tip over a sample card and deletes it at the end', async ({ page }) => {
  await page.goto('/');
  await expect(tip(page)).toContainText('Add a card');
  await expect(tip(page)).toContainText('1 of 7');
  await expect(cardNames(page)).toHaveText(['Sample card']);

  const titles = [
    'Your cards stay on your phone',
    'Show it at the checkout',
    'Tags',
    'Lock-screen tile',
    'Filter by tag',
  ];
  for (const title of titles) {
    await page.getByTestId('tour-next').click();
    await expect(tip(page).locator('h2')).toHaveText(title);
  }
  await page.getByTestId('tour-next').click();
  await expect(tip(page)).toContainText("You're ready");
  await expect(page.locator('#container')).toContainText('No cards yet.');

  await page.getByTestId('tour-start').click();
  await expect(page.getByTestId('tour')).toBeHidden();
  await page.reload();
  await expect(page.locator('#container')).toContainText('No cards yet.');
  await expect(page.getByTestId('tour')).toBeHidden();
});

test('ends the tour at any tip and deletes the sample card', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tour-next').click();
  await page.getByTestId('tour-next').click();
  await expect(tip(page)).toContainText('Show it at the checkout');

  await page.getByTestId('tour-end').click();
  await expect(page.getByTestId('tour')).toBeHidden();
  await expect(page.locator('#container')).toContainText('No cards yet.');
});

test('ends the tour with Escape', async ({ page }) => {
  await page.goto('/');
  await expect(tip(page)).toContainText('Add a card');
  await expect(page.locator('ion-router-outlet')).toHaveAttribute('inert');

  await page.keyboard.press('Escape');
  await expect(page.getByTestId('tour')).toBeHidden();
  await expect(page.locator('ion-router-outlet')).not.toHaveAttribute('inert');
  await expect(page.locator('#container')).toContainText('No cards yet.');
});

test('deletes the sample card of a tour that was interrupted', async ({ page }) => {
  await page.goto('/');
  await expect(cardNames(page)).toHaveText(['Sample card']);

  await page.reload();
  await expect(page.locator('#container')).toContainText('No cards yet.');
  await expect(page.getByTestId('tour')).toBeHidden();
});

test('opens the editor or the backup page from the last tip', async ({ page }) => {
  await page.goto('/');
  for (let i = 0; i < 6; i++) {
    await page.getByTestId('tour-next').click();
  }
  await page.getByTestId('tour-import').click();
  await expect(page).toHaveURL(/\/backup$/);

  await page.goto('/settings');
  await page.getByTestId('show-tour').click();
  for (let i = 0; i < 6; i++) {
    await page.getByTestId('tour-next').click();
  }
  await page.getByTestId('tour-scan').click();
  await expect(page.getByText('New card')).toBeVisible();
});
