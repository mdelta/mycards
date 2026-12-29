import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

/** Ionic's scroll assist briefly adds a disabled clone of a focused input. */
const field = (page: Page, label: string) =>
  page.getByLabel(label, { exact: true }).and(page.locator(':not(.cloned-input)'));

async function addCard(page: Page, storeName: string, cardId: string, favorite = false): Promise<void> {
  await page.getByTestId('add-card').click();
  await expect(page.getByText('New card')).toBeVisible();
  await field(page, 'Store name').fill(storeName);
  await field(page, 'Card ID').fill(cardId);
  if (favorite) {
    await page.getByRole('switch', { name: 'Favorite' }).click();
  }
  await page.getByRole('button', { name: 'Save' }).click();
}

const cardNames = (page: Page) => page.getByTestId('card-item').locator('h2');
const detail = (page: Page) => page.locator('app-card-detail');

async function openEditor(page: Page, storeName: string): Promise<void> {
  await cardNames(page).filter({ hasText: storeName }).click();
  await detail(page).getByLabel('Edit', { exact: true }).click();
  await expect(page.getByText('Edit card')).toBeVisible();
}

test('shows the empty card list', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#container')).toContainText('No cards yet.');
});

test('creates, lists, searches, edits and deletes cards', async ({ page }) => {
  await page.goto('/');

  await addCard(page, 'Bakery', '111');
  await addCard(page, 'Pharmacy', '222', true);
  await expect(cardNames(page)).toHaveText(['Pharmacy', 'Bakery']);

  await page.getByPlaceholder('Search cards').fill('bak');
  await expect(cardNames(page)).toHaveText(['Bakery']);
  await page.getByPlaceholder('Search cards').fill('');

  await page.reload();
  await expect(cardNames(page)).toHaveText(['Pharmacy', 'Bakery']);

  await cardNames(page).filter({ hasText: 'Bakery' }).click();
  await expect(detail(page).getByTestId('card-id')).toHaveText('111');
  await expect(detail(page)).toContainText('No barcode type set');
  await detail(page).getByLabel('Edit', { exact: true }).click();
  await expect(page.getByText('Edit card')).toBeVisible();
  await field(page, 'Balance').fill('-1');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Balance must not be negative.')).toBeVisible();
  await field(page, 'Balance').fill('');
  await field(page, 'Store name').fill('Bakery Müller');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(detail(page).locator('ion-title')).toHaveText('Bakery Müller');
  await detail(page).locator('ion-back-button').click();
  await expect(cardNames(page)).toHaveText(['Pharmacy', 'Bakery Müller']);

  for (const name of ['Pharmacy', 'Bakery Müller']) {
    await openEditor(page, name);
    await page.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  }
  await expect(page.locator('#container')).toContainText('No cards yet.');
});

async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let step = 1; step <= 10; step++) {
    await page.mouse.move(from.x + ((to.x - from.x) * step) / 10, from.y + ((to.y - from.y) * step) / 10);
  }
  await page.mouse.up();
}

const centerOf = async (page: Page, selector: ReturnType<Page['locator']>) => {
  const box = await selector.boundingBox();
  if (!box) {
    throw new Error('not visible');
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const position = (page: Page) => detail(page).getByTestId('position');

/**
 * Swipes on the barcode and waits until the card page changed. Retried, as Ionic ignores gestures
 * while a page transition still runs; the URL check prevents a second swipe after a successful one.
 */
async function swipe(page: Page, deltaX: number): Promise<void> {
  const before = page.url();
  await expect(async () => {
    if (page.url() === before) {
      const from = await centerOf(page, detail(page).getByTestId('presentation'));
      await drag(page, from, { x: from.x + deltaX, y: from.y });
    }
    await expect(page).not.toHaveURL(before, { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await expect(page.locator('app-card-detail')).toHaveCount(1);
}

test('sorts cards by hand within their group and swipes between them', async ({ page }) => {
  await page.goto('/');
  await addCard(page, 'Alpha', '1');
  await addCard(page, 'Beta', '2');
  await addCard(page, 'Gamma', '3');
  await addCard(page, 'Star', '4', true);
  await expect(cardNames(page)).toHaveText(['Star', 'Alpha', 'Beta', 'Gamma']);

  await page.getByRole('button', { name: 'Sort cards' }).click();
  const handles = page.getByTestId('sort-item').locator('ion-reorder');
  await drag(page, await centerOf(page, handles.nth(3)), await centerOf(page, handles.nth(1)));
  await expect(page.getByTestId('sort-item').locator('h2')).toHaveText(['Star', 'Gamma', 'Alpha', 'Beta']);
  // A normal card cannot move above the favorites.
  await drag(page, await centerOf(page, handles.nth(1)), await centerOf(page, handles.nth(0)));
  await expect(page.getByTestId('sort-item').locator('h2')).toHaveText(['Star', 'Gamma', 'Alpha', 'Beta']);
  await page.getByTestId('sort-done').click();

  await page.reload();
  await expect(cardNames(page)).toHaveText(['Star', 'Gamma', 'Alpha', 'Beta'], { timeout: 15000 });

  await cardNames(page).filter({ hasText: 'Gamma' }).click();
  await expect(position(page)).toHaveText('Card 2 of 4. Swipe left or right for the next card.');
  await swipe(page, -200);
  await expect(detail(page).locator('ion-title')).toHaveText('Alpha');
  await expect(detail(page).getByTestId('card-id')).toHaveText('1');
  await swipe(page, -200);
  await expect(detail(page).locator('ion-title')).toHaveText('Beta');
  await expect(position(page)).toContainText('Card 4 of 4');
  // The last card: swiping further keeps it.
  await expect(swipe(page, -200)).rejects.toThrow();
  await expect(detail(page).locator('ion-title')).toHaveText('Beta');
  await swipe(page, 200);
  await expect(detail(page).locator('ion-title')).toHaveText('Alpha');

  await detail(page).locator('ion-back-button').click();
  await expect(cardNames(page)).toHaveText(['Star', 'Gamma', 'Alpha', 'Beta']);
});

test('validates the barcode value and shows the barcode', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('add-card').click();
  await field(page, 'Store name').fill('Grocer');
  await field(page, 'Card ID').fill('5901234123458');
  await page.getByTestId('barcode-type').click();
  await page.getByTestId('barcode-type-search').locator('input').fill('ean');
  await expect(page.getByTestId('barcode-type-experimental')).toBeVisible();
  await page
    .getByTestId('barcode-type-option')
    .filter({ hasText: /^EAN-13$/ })
    .click();
  await expect(page.getByTestId('barcode-type')).toContainText('EAN-13');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Not a valid value for barcode type EAN-13.')).toBeVisible();

  await field(page, 'Card ID').fill('5901234123457');
  await page.getByRole('button', { name: 'Save' }).click();
  await cardNames(page).filter({ hasText: 'Grocer' }).click();

  const barcode = detail(page).getByRole('img', { name: 'Barcode of Grocer' });
  await expect(barcode).toBeVisible();
  await expect(barcode).toHaveAttribute('src', /^data:image\/svg\+xml/);
  expect(await barcode.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(detail(page).getByTestId('card-id')).toHaveText('5901234123457');
});

test('opens the editor directly from + in the browser, with the cursor in the store name', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('add-card').click();
  await expect(page.getByText('New card')).toBeVisible();
  await expect(page.getByText('Scan barcode')).toHaveCount(0);
  await expect(field(page, 'Store name')).toBeFocused();
});

test('pre-fills a new card from scan results', async ({ page }) => {
  await page.goto('/cards/new?scannedType=EAN_13&scannedValue=5901234123457');
  await expect(page.getByLabel('Card ID', { exact: true })).toHaveValue('5901234123457');
  await field(page, 'Store name').fill('Scanned shop');
  await page.getByRole('button', { name: 'Save' }).click();

  await cardNames(page).filter({ hasText: 'Scanned shop' }).click();
  await expect(detail(page).getByRole('img', { name: 'Barcode of Scanned shop' })).toBeVisible();
});

test('exports with a password and restores it with a clean import', async ({ page }) => {
  await page.goto('/');
  await addCard(page, 'Bakery', '111', true);
  await addCard(page, 'Pharmacy', '222');

  await page.getByRole('link', { name: 'Export and import' }).click();
  await page.getByLabel('Password (optional)').fill('secret');
  await page.getByLabel('Repeat password').fill('secret');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toMatch(/^mycards-\d{4}-\d{2}-\d{2}\.zip$/);
  const exportPath = await download.path();
  await expect(page.getByText('Export file created.')).toBeVisible();

  await page.locator('app-backup ion-back-button').click();
  await addCard(page, 'Grocer', '333');
  await openEditor(page, 'Bakery');
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(cardNames(page)).toHaveText(['Pharmacy', 'Grocer']);

  await page.getByRole('link', { name: 'Export and import' }).click();
  await page.getByRole('switch', { name: /Clean import/ }).click();
  const chooserEvent = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await (await chooserEvent).setFiles(exportPath);

  const dialog = page.getByRole('alertdialog');
  await dialog.getByPlaceholder('Password').fill('wrong');
  await dialog.getByRole('button', { name: 'OK' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('Wrong password. Try again.');
  await page.getByRole('alertdialog').getByPlaceholder('Password').fill('secret');
  await page.getByRole('alertdialog').getByRole('button', { name: 'OK' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('All 2 current cards will be deleted');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Import' }).click();
  await expect(page.getByText('2 cards imported.')).toBeVisible();

  await page.locator('app-backup ion-back-button').click();
  await expect(cardNames(page)).toHaveText(['Bakery', 'Pharmacy']);
});

test('adds tags, color, icon and links, filters by tag and opens links', async ({ page, context }) => {
  await context.route(/^https:\/\/(coupons\.example\.com|www\.openstreetmap\.org)\//, (route) =>
    route.fulfill({ body: 'ok', contentType: 'text/plain' }),
  );
  await page.goto('/');
  await addCard(page, 'Pharmacy', '222');

  await page.getByTestId('add-card').click();
  await field(page, 'Store name').fill('Bakery');
  await field(page, 'Card ID').fill('111');
  await page.getByRole('radio', { name: '#1565C0' }).click();
  await page.getByText('Icon', { exact: true }).click();
  await page.getByRole('radio', { name: 'Cafe' }).click();
  await page.getByTestId('add-tags').click();
  await expect(page.getByText('No tags yet. Type a name to create one.')).toBeVisible();
  await expect(field(page, 'Tag name')).toBeFocused();
  await field(page, 'Tag name').fill('Food');
  await page.getByTestId('tag-picker-create').click();
  await page.getByTestId('tag-picker-done').click();
  await field(page, 'Homepage (https://…)').fill('bakery.example.com');
  await page.getByTestId('add-website').click();
  await field(page, 'Label (optional)').fill('Coupons');
  await field(page, 'Website (https://…)').fill('https://coupons.example.com/');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Enter a full web address starting with https:// or http://.')).toBeVisible();
  await field(page, 'Homepage (https://…)').fill('https://bakery.example.com/');
  await page.getByRole('button', { name: 'Save' }).click();

  await expect(cardNames(page)).toHaveText(['Pharmacy', 'Bakery']);
  await page.getByTestId('tag-filter').filter({ hasText: 'Food' }).click();
  await expect(cardNames(page)).toHaveText(['Bakery']);
  await page.reload();
  await expect(cardNames(page)).toHaveText(['Pharmacy', 'Bakery']);

  await cardNames(page).filter({ hasText: 'Bakery' }).click();
  await expect(detail(page)).toContainText('Food');
  const popup = page.waitForEvent('popup');
  await detail(page).getByTestId('website').filter({ hasText: 'Coupons' }).click();
  await (await popup).waitForURL('https://coupons.example.com/');

  const mapPopup = page.waitForEvent('popup');
  await detail(page).getByTestId('shop-search').click();
  await (await mapPopup).waitForURL('https://www.openstreetmap.org/search?query=Bakery');
});

test('assigns an existing tag from the filtered tag list', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('add-card').click();
  await field(page, 'Store name').fill('Bakery');
  await field(page, 'Card ID').fill('111');
  await page.getByTestId('add-tags').click();
  for (const name of ['Food', 'Travel']) {
    await field(page, 'Tag name').fill(name);
    await page.getByTestId('tag-picker-create').click();
  }
  await page.getByTestId('tag-picker-done').click();
  await page.getByRole('button', { name: 'Save' }).click();
  await addCard(page, 'Hotel', '222');

  await openEditor(page, 'Hotel');
  await page.getByTestId('add-tags').click();
  await field(page, 'Tag name').fill('tra');
  await expect(page.getByTestId('tag-picker-option')).toHaveText(['Travel']);
  await page.getByTestId('tag-picker-option').getByText('Travel').click();
  await page.getByTestId('tag-picker-done').click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(detail(page).getByRole('listitem').filter({ hasText: 'Travel' })).toBeVisible();
  await detail(page).getByRole('button', { name: 'back' }).click();

  await page.getByTestId('tag-filter').filter({ hasText: 'Travel' }).click();
  await expect(cardNames(page)).toHaveText(['Bakery', 'Hotel']);
  await page.getByTestId('tag-filter').filter({ hasText: 'Travel' }).click();
  await page.getByTestId('tag-filter').filter({ hasText: 'Food' }).click();
  await expect(cardNames(page)).toHaveText(['Bakery']);
});

/** A 4 × 2 px PNG (left half red, right half blue). */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAADwyuo0AAAAE0lEQVR4nGP4z8AARGDiPwMyBwBnsgf5Q2OaZwAAAABJRU5ErkJggg==',
  'base64',
);

async function chooseImage(page: Page, slot: string): Promise<void> {
  await page.getByTestId(slot).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose from gallery' }).click();
  await (await chooser).setFiles({ name: 'card.png', mimeType: 'image/png', buffer: PNG });
}

test('filters the card list by several tags when set so in Settings', async ({ page }) => {
  await page.goto('/settings');
  const tagFilter = page.getByTestId('tag-filter-mode');
  await expect(tagFilter).toContainText('One tag');
  await tagFilter.click();
  await page.getByRole('radio', { name: 'Several tags (cards with all of them)' }).click();
  await page.reload();
  await expect(tagFilter).toContainText('Several tags');

  await page.goto('/');
  for (const [storeName, tags] of [
    ['Bakery', ['Food']],
    ['Dinner show', ['Food', 'Fun']],
    ['Cinema', ['Fun']],
  ] as const) {
    await page.getByTestId('add-card').click();
    await field(page, 'Store name').fill(storeName);
    await field(page, 'Card ID').fill('1');
    await page.getByTestId('add-tags').click();
    for (const tag of tags) {
      await field(page, 'Tag name').fill(tag);
      const existing = page.getByTestId('tag-picker-option').filter({ hasText: tag });
      if (await existing.count()) {
        await existing.getByText(tag).click();
      } else {
        await page.getByTestId('tag-picker-create').click();
      }
    }
    await page.getByTestId('tag-picker-done').click();
    await page.getByRole('button', { name: 'Save' }).click();
  }
  await expect(cardNames(page)).toHaveText(['Bakery', 'Dinner show', 'Cinema']);

  const chip = (name: string) => page.getByTestId('tag-filter').filter({ hasText: name });
  await chip('Food').click();
  await expect(cardNames(page)).toHaveText(['Bakery', 'Dinner show']);
  await chip('Fun').click();
  await expect(cardNames(page)).toHaveText(['Dinner show']);
  await chip('Food').click();
  await expect(cardNames(page)).toHaveText(['Dinner show', 'Cinema']);

  await page.getByLabel('Settings', { exact: true }).click();
  await tagFilter.click();
  await page.getByRole('radio', { name: 'One tag' }).click();
  await page.locator('app-settings ion-back-button').click();
  await expect(cardNames(page)).toHaveText(['Bakery', 'Dinner show', 'Cinema']);
  await expect(chip('Fun')).toHaveAttribute('aria-pressed', 'false');
});

test('adds front and back photos and a custom icon image', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('add-card').click();
  await field(page, 'Store name').fill('Bakery');
  await field(page, 'Card ID').fill('111');

  await chooseImage(page, 'photo-front');
  await expect(page.getByTestId('photo-front').locator('img')).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
  await chooseImage(page, 'photo-back');
  await page.getByText('Icon', { exact: true }).click();
  await chooseImage(page, 'icon-image');
  await expect(page.getByTestId('avatar-preview').locator('img')).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(cardNames(page)).toHaveText(['Bakery']);

  await page.reload();
  await expect(page.getByTestId('card-item').locator('app-card-avatar img')).toBeVisible();
  await cardNames(page).filter({ hasText: 'Bakery' }).click();
  await expect(detail(page).getByTestId('photo')).toHaveCount(2);
  await expect(detail(page).getByAltText('Back of the card')).toBeVisible();

  await detail(page).getByLabel('Edit', { exact: true }).click();
  await page.getByTestId('photo-back').click();
  await page.getByRole('button', { name: 'Remove photo' }).click();
  await expect(page.getByTestId('photo-back').locator('img')).toHaveCount(0);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(detail(page).getByTestId('photo')).toHaveCount(1);
});

test('makes a card a favorite with the star on the card screen', async ({ page }) => {
  await page.goto('/');
  await addCard(page, 'Alpha', '1');
  await addCard(page, 'Beta', '2');
  await expect(cardNames(page)).toHaveText(['Alpha', 'Beta']);

  await cardNames(page).filter({ hasText: 'Beta' }).click();
  const star = detail(page).getByRole('button', { name: 'Favorite' });
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await expect(position(page)).toContainText('Card 1 of 2');

  await detail(page).locator('ion-back-button').click();
  await expect(cardNames(page)).toHaveText(['Beta', 'Alpha']);
});

test('opens a photo full screen, switches photos by swiping and zooms with a double tap', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('add-card').click();
  await field(page, 'Store name').fill('Bakery');
  await field(page, 'Card ID').fill('2');
  await chooseImage(page, 'photo-front');
  await chooseImage(page, 'photo-back');
  await page.getByRole('button', { name: 'Save' }).click();
  await cardNames(page).filter({ hasText: 'Bakery' }).click();

  await detail(page).getByAltText('Front of the card').click();
  const viewer = page.locator('app-photo-viewer');
  const photo = viewer.getByTestId('viewer-photo');
  await expect(photo).toHaveAttribute('alt', 'Front of the card');
  await expect(viewer.getByTestId('photo-count')).toHaveText('1 of 2');

  const box = (await viewer.getByTestId('photo-viewer').boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, y, { steps: 5 });
  await page.mouse.up();
  await expect(photo).toHaveAttribute('alt', 'Back of the card');
  await expect(viewer.getByTestId('photo-count')).toHaveText('2 of 2');

  await photo.dblclick();
  await expect(photo).toHaveAttribute('style', /scale\(2\.5\)/);
  await photo.dblclick();
  await expect(photo).toHaveAttribute('style', /scale\(1\)/);

  await viewer.getByTestId('close-viewer').click();
  await expect(viewer).toHaveCount(0);
  await expect(detail(page).locator('ion-title')).toHaveText('Bakery');
});

test('shows front and back photos via a button when set so in Settings', async ({ page }) => {
  await page.goto('/settings');
  const photoSetting = page.getByTestId('card-photos');
  await expect(photoSetting).toContainText('Show in card view');
  await photoSetting.click();
  await page.getByRole('radio', { name: 'Show via button' }).click();
  await page.reload();
  await expect(photoSetting).toContainText('Show via button');

  await page.goto('/');
  await addCard(page, 'Plain', '1');
  await page.getByTestId('add-card').click();
  await field(page, 'Store name').fill('Bakery');
  await field(page, 'Card ID').fill('2');
  await chooseImage(page, 'photo-front');
  await chooseImage(page, 'photo-back');
  await page.getByRole('button', { name: 'Save' }).click();

  await cardNames(page).filter({ hasText: 'Plain' }).click();
  await expect(detail(page).getByTestId('shop-search')).toBeVisible();
  await expect(detail(page).getByTestId('show-photos')).toHaveCount(0);
  await detail(page).locator('ion-back-button').click();

  await cardNames(page).filter({ hasText: 'Bakery' }).click();
  await expect(detail(page).getByTestId('shop-search')).toBeVisible();
  await expect(detail(page).getByTestId('photo')).toHaveCount(0);
  await detail(page).getByTestId('show-photos').click();
  const photos = page.locator('app-card-photos');
  await expect(photos.locator('ion-title')).toHaveText('Bakery');
  await expect(photos.getByTestId('photo')).toHaveCount(2);
  await expect(photos.getByAltText('Front of the card')).toBeVisible();

  await photos.getByAltText('Back of the card').click();
  const viewer = page.locator('app-photo-viewer');
  await expect(viewer.getByTestId('photo-count')).toHaveText('2 of 2');
  await viewer.getByTestId('close-viewer').click();
  await expect(viewer).toHaveCount(0);

  await photos.locator('ion-back-button').click();
  await expect(detail(page).locator('ion-title')).toHaveText('Bakery');
});

test('exports in Catima format and imports the file as new cards', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('add-card').click();
  await field(page, 'Store name').fill('Bakery');
  await field(page, 'Card ID').fill('111');
  await field(page, 'Homepage (https://…)').fill('https://bakery.example.com/');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(cardNames(page)).toHaveText(['Bakery']);

  await page.getByRole('link', { name: 'Export and import' }).click();
  await page.getByRole('radio', { name: 'Catima format (for the Catima app)' }).click();
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await expect(page.getByRole('alertdialog')).toContainText('Catima has no place for: homepage.');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Export' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toMatch(/^catima_\d{8}\.zip$/);
  const exportPath = await download.path();

  const chooserEvent = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await (await chooserEvent).setFiles(exportPath);
  await expect(page.getByRole('alertdialog')).toContainText('added as new cards');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Import' }).click();
  await expect(page.getByText('1 cards imported.')).toBeVisible();

  await page.locator('app-backup ion-back-button').click();
  await expect(cardNames(page)).toHaveText(['Bakery', 'Bakery']);
});
