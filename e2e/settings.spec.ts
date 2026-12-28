import { expect, test } from '@playwright/test';
import { join } from 'node:path';

test('chooses a theme that is kept after a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByText('Theme')).toBeVisible();
  const html = page.locator('html');
  await expect(html).not.toHaveClass(/ion-palette-dark/);
  const primary = () => html.evaluate((el) => getComputedStyle(el).getPropertyValue('--ion-color-primary').trim());
  expect(await primary()).toBe('#0f766e');
  const groupTitle = page.locator('ion-list-header').first();
  await expect(groupTitle).toHaveCSS('color', 'rgb(15, 118, 110)');
  await expect(groupTitle).toHaveCSS('font-weight', '600');

  const theme = page.getByTestId('theme');
  await theme.click();
  await page.getByRole('radio', { name: 'Dark' }).click();
  await expect(html).toHaveClass(/ion-palette-dark/);
  expect(await primary()).toBe('#14b8a6');
  await expect(groupTitle).toHaveCSS('color', 'rgb(20, 184, 166)');
  await page.reload();
  await expect(html).toHaveClass(/ion-palette-dark/);
  await expect(theme).toContainText('Dark');

  await theme.click();
  await page.getByRole('radio', { name: 'System default' }).click();
  await expect(html).not.toHaveClass(/ion-palette-dark/);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html).toHaveClass(/ion-palette-dark/);
});

test('chooses German, which is kept after a reload, and goes back to the browser language', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Settings' }).click();
  const language = page.getByTestId('language');
  await language.click();
  await page.getByRole('radio', { name: 'Deutsch' }).click();
  await expect(page.getByText('Darstellung')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');

  await page.reload();
  await expect(page.getByText('Darstellung')).toBeVisible();
  await expect(language).toContainText('Deutsch');

  await language.click();
  await page.getByRole('radio', { name: 'Systemstandard' }).click();
  await expect(page.getByText('Appearance')).toBeVisible();
});

test('shows the privacy policy, licenses and version', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByTestId('app-version')).toHaveText('Browser version');

  await page.getByText('Privacy policy').click();
  await expect(page.getByRole('heading', { name: 'MyCards privacy policy' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'privacy-policy@orisian.de' })).toBeVisible();
  await page.locator('app-privacy ion-back-button').click();

  // Only Android builds contain the native license list (ADR-0019).
  await page.route('**/assets/licenses/android-libraries.json', (route) =>
    route.fulfill({ path: join(__dirname, 'fixtures', 'android-libraries.json') }),
  );
  await page.getByText('Licenses').click();
  const android = page.getByTestId('android');
  await expect(android).toContainText('com.google.mlkit:barcode-scanning');
  const core = android.locator('ion-accordion').filter({ hasText: 'androidx.core:core' }).first();
  await core.locator('ion-item').click();
  await expect(core.locator('pre')).toContainText('Apache License');
});

test('wraps long switch labels instead of cutting them off', async ({ page }) => {
  await page.goto('/settings');
  const label = page.getByTestId('swipe-between-cards').locator('ion-label');
  await expect(label).toContainText('previous card in the list.');
  expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect((await label.boundingBox())!.height).toBeGreaterThan(40);
});

test('contacts the developer via GitHub issues or by email', async ({ page }) => {
  await page.goto('/settings');
  await page.getByTestId('contact').click();
  const popup = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'GitHub issues' }).click();
  await (await popup).waitForURL('https://github.com/mdelta/mycards/issues');

  await page.getByTestId('contact').click();
  await page.getByRole('button', { name: 'Send email' }).click();
  // The browser build cannot open an email app.
  await expect(page.getByText('No app found to open this link.')).toBeVisible();
});
