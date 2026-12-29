import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActionSheetController, AlertController, NavController, ToastController } from '@ionic/angular';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../../assets/i18n/en.json';
import { aCard } from '../../../../testing/card-builder';
import { InMemoryCardRepository } from '../../../../testing/in-memory-card-repository';
import { InMemoryPhotoStore } from '../../../../testing/in-memory-photo-store';
import type { CardPhotos } from '../../../domain/model/settings';
import type { BarcodeRenderer } from '../../../domain/ports/barcode-renderer';
import { BwipBarcodeRenderer } from '../../../infrastructure/barcode/bwip-barcode-renderer';
import {
  BACKUP_FILES,
  BARCODE_RENDERER,
  CARD_REPOSITORY,
  EXTERNAL_LAUNCHER,
  PHOTO_STORE,
  PRESENTATION_MODE,
  SETTINGS_STORE,
  cardServiceProvider,
  cardShareServiceProvider,
} from '../../../infrastructure/providers';
import { PhotoViewer } from '../../photo-viewer/photo-viewer';
import { CardListFilter } from '../../state/card-list-filter';

import { CardDetailPage } from './card-detail.page';

describe('CardDetailPage', () => {
  let repository: InMemoryCardRepository;
  let fixture: ComponentFixture<CardDetailPage>;
  const presentation = { enter: vi.fn(async () => undefined), exit: vi.fn(async () => undefined) };
  const viewer = { open: vi.fn(async () => undefined) };
  let launcherResult: boolean;
  const launcher = { open: vi.fn(async () => launcherResult) };
  const toast = { present: vi.fn() };
  const toasts = { create: vi.fn(async () => toast) };
  const nav = { navigateForward: vi.fn(async () => true) };
  let sheetRole: string | undefined;
  const actionSheets = {
    create: vi.fn(async () => ({ present: async () => undefined, onDidDismiss: async () => ({ role: sheetRole }) })),
  };
  let alertRole: string | undefined;
  const alerts = {
    create: vi.fn(async () => ({ present: async () => undefined, onDidDismiss: async () => ({ role: alertRole }) })),
  };
  const files = { share: vi.fn(async () => undefined), pick: vi.fn() };
  let swipeSetting: boolean;
  let photoSetting: CardPhotos;

  async function show(
    id: string,
    renderer: BarcodeRenderer = new BwipBarcodeRenderer(),
    filterQuery = '',
  ): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [
        CardDetailPage,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
          preloadLangs: true,
        }),
      ],
      providers: [
        provideRouter([]),
        { provide: CARD_REPOSITORY, useValue: repository },
        cardServiceProvider(),
        { provide: BARCODE_RENDERER, useValue: renderer },
        { provide: PRESENTATION_MODE, useValue: presentation },
        { provide: EXTERNAL_LAUNCHER, useValue: launcher },
        { provide: ToastController, useValue: toasts },
        { provide: NavController, useValue: nav },
        { provide: ActionSheetController, useValue: actionSheets },
        { provide: AlertController, useValue: alerts },
        { provide: BACKUP_FILES, useValue: files },
        { provide: PhotoViewer, useValue: viewer },
        cardShareServiceProvider(),
        {
          provide: SETTINGS_STORE,
          useValue: { swipeBetweenCards: async () => swipeSetting, cardPhotos: async () => photoSetting },
        },
        {
          provide: PHOTO_STORE,
          useValue: new InMemoryPhotoStore({ f: new Uint8Array([1]), b: new Uint8Array([2]), i: new Uint8Array([3]) }),
        },
      ],
    }).compileComponents();
    TestBed.inject(CardListFilter).query.set(filterQuery);
    fixture = TestBed.createComponent(CardDetailPage);
    fixture.componentRef.setInput('id', id);
    await fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    launcherResult = true;
    sheetRole = undefined;
    alertRole = undefined;
    swipeSetting = true;
    photoSetting = 'inline';
    repository = new InMemoryCardRepository([
      aCard({ id: 'ean', storeName: 'Bakery', cardId: '5901234123457', barcodeType: 'EAN_13' }),
      aCard({ id: 'plain', storeName: 'Pharmacy', cardId: '42', balance: 0, balanceType: 'points', note: 'Hi' }),
      aCard({ id: 'broken', cardId: 'abc', barcodeType: 'EAN_13' }),
    ]);
  });

  it('shows the barcode and card ID, brightens the screen and records the use', async () => {
    const element = await show('ean');

    const img = element.querySelector('img');
    expect(img?.getAttribute('alt')).toBe('Barcode of Bakery');
    expect(img?.getAttribute('src')).toMatch(/^data:image\/svg\+xml;charset=utf-8,%3Csvg/);
    expect(element.querySelector('[data-testid="card-id"]')?.textContent).toBe('5901234123457');
    expect(element.querySelector('ion-title')?.textContent).toContain('Bakery');
    expect(presentation.enter).toHaveBeenCalled();
    await vi.waitFor(async () => expect((await repository.findById('ean'))?.lastUsedAt).toBeDefined());
  });

  it('shows only the card ID and details when no barcode type is set', async () => {
    const element = await show('plain');

    expect(element.querySelector('img')).toBeNull();
    expect(element.textContent).toContain('No barcode type set');
    expect(element.textContent).toContain('0 points');
    expect(element.textContent).toContain('Hi');
  });

  it('explains when the barcode cannot be drawn', async () => {
    const element = await show('broken');

    expect(element.querySelector('img')).toBeNull();
    expect(element.textContent).toContain('This barcode cannot be displayed');
    expect(element.querySelector('[data-testid="card-id"]')?.textContent).toBe('abc');
  });

  it('shows a message for an unknown card', async () => {
    const element = await show('missing');

    expect(element.textContent).toContain('This card does not exist.');
    expect(element.querySelector('[data-testid="presentation"]')).toBeNull();
  });

  it('restores the screen when leaving', async () => {
    await show('ean');

    fixture.componentInstance.ionViewWillLeave();

    expect(presentation.exit).toHaveBeenCalled();
  });

  describe('tags and links', () => {
    beforeEach(async () => {
      await repository.saveAll(
        [
          aCard({
            id: 'linked',
            storeName: 'Bakery',
            tagIds: ['t1'],
            homepageUrl: 'https://bakery.example.com',
            shopSearchTerm: 'Bakery Berlin',
            websites: [{ label: 'Coupons', url: 'https://coupons.example.com' }],
          }),
        ],
        { tags: [{ id: 't1', name: 'Food' }] },
      );
    });

    it('shows the tags, the shop search, the homepage and the extra websites', async () => {
      const element = await show('linked');

      expect(element.textContent).toContain('Food');
      expect(element.querySelector('[data-testid="shop-search"]')).not.toBeNull();
      const sites = [...element.querySelectorAll('[data-testid="website"]')].map((item) => item.textContent);
      expect(sites).toHaveLength(2);
      expect(sites[0]).toContain('bakery.example.com');
      expect(sites[1]).toContain('Coupons');
    });

    it('opens a website externally', async () => {
      const element = await show('linked');

      (element.querySelectorAll('[data-testid="website"]')[1] as HTMLElement).click();
      await fixture.whenStable();

      expect(launcher.open).toHaveBeenCalledWith('https://coupons.example.com');
      expect(toasts.create).not.toHaveBeenCalled();
    });

    it('searches for the shop in the map app', async () => {
      const element = await show('linked');

      (element.querySelector('[data-testid="shop-search"]') as HTMLElement).click();
      await fixture.whenStable();

      expect(launcher.open).toHaveBeenCalledWith('geo:0,0?q=Bakery%20Berlin');
    });

    it('tells the user when no app can open a link', async () => {
      launcherResult = false;
      await show('linked');

      await fixture.componentInstance.openUrl('https://bakery.example.com');

      expect(toasts.create).toHaveBeenCalledWith(expect.objectContaining({ message: en.cardDetail.openFailed }));
      expect(toast.present).toHaveBeenCalled();
    });

    it('does not launch a stored homepage that is not a web URL', async () => {
      await show('linked');

      await fixture.componentInstance.openUrl('intent://scan#Intent;end');

      expect(launcher.open).not.toHaveBeenCalled();
      expect(toasts.create).toHaveBeenCalledWith(expect.objectContaining({ message: en.cardDetail.openFailed }));
    });

    it('hides the link section for a card without links', async () => {
      const element = await show('plain');

      expect(element.querySelectorAll('[data-testid="website"]')).toHaveLength(0);
      expect(element.querySelector('[data-testid="shop-search"]')).not.toBeNull();
    });
  });

  it('shows the photos below the details, but not the icon image', async () => {
    const photos = [
      { id: 'i', role: 'icon' as const },
      { id: 'f', role: 'front' as const },
      { id: 'b', role: 'back' as const },
    ];
    await repository.save(aCard({ id: 'photos', photos }));
    const element = await show('photos');
    for (let i = 0; i < 3; i++) {
      await fixture.whenStable();
      fixture.detectChanges();
    }

    const images = [...element.querySelectorAll('[data-testid="photo"]')];
    expect(images.map((img) => img.getAttribute('alt'))).toEqual(['Front of the card', 'Back of the card']);
    expect(images.map((img) => img.getAttribute('src'))).toEqual([
      'data:image/jpeg;base64,AQ==',
      'data:image/jpeg;base64,Ag==',
    ]);

    (images[1].closest('button') as HTMLButtonElement).click();
    expect(viewer.open).toHaveBeenCalledWith(photos.slice(1), 1);
  });

  describe('photo setting', () => {
    beforeEach(async () => {
      await repository.save(
        aCard({
          id: 'photos',
          photos: [
            { id: 'f', role: 'front' },
            { id: 'i', role: 'icon' },
          ],
        }),
      );
    });

    it('shows a "Show photos" row instead of the photos with "Show via button"', async () => {
      photoSetting = 'button';
      const element = await show('photos');

      expect(element.querySelector('[data-testid="photo"]')).toBeNull();
      const row = element.querySelector('[data-testid="show-photos"]');
      expect(row?.textContent).toContain('Show photos');
      expect(row?.getAttribute('href')).toBe('/cards/photos/photos');
    });

    it('offers no button for a card without front or back photo', async () => {
      photoSetting = 'button';
      await repository.save(aCard({ id: 'icon-only', photos: [{ id: 'i', role: 'icon' }] }));
      const element = await show('icon-only');

      expect(element.querySelector('[data-testid="show-photos"]')).toBeNull();
    });

    it('shows neither photos nor the button with "Don\'t show"', async () => {
      photoSetting = 'hidden';
      const element = await show('photos');

      expect(element.querySelector('[data-testid="photo"]')).toBeNull();
      expect(element.querySelector('[data-testid="show-photos"]')).toBeNull();
    });
  });

  it('makes the card a favorite with the star and back, updating the position', async () => {
    repository = new InMemoryCardRepository([
      aCard({ id: 'a', storeName: 'A', sortOrder: 0 }),
      aCard({ id: 'b', storeName: 'B', sortOrder: 1 }),
    ]);
    const element = await show('b');
    const star = (): Element | null => element.querySelector('[data-testid="favorite"]');
    expect(star()?.getAttribute('aria-pressed')).toBe('false');
    expect(element.querySelector('[data-testid="position"]')?.textContent).toContain('Card 2 of 2');

    const pending = fixture.componentInstance.toggleFavorite(fixture.componentInstance.card()!);
    fixture.detectChanges();
    expect(fixture.componentInstance.favoritePending()).toBe(true);
    const toolbarButtons = [...element.querySelectorAll('ion-header ion-button')] as HTMLIonButtonElement[];
    expect(toolbarButtons.map((button) => button.disabled)).toEqual([true, false, true]);
    await pending;
    fixture.detectChanges();

    expect(fixture.componentInstance.favoritePending()).toBe(false);
    expect((await repository.findById('b'))?.favorite).toBe(true);
    expect(star()?.getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector('[data-testid="position"]')?.textContent).toContain('Card 1 of 2');

    await fixture.componentInstance.toggleFavorite(fixture.componentInstance.card()!);
    fixture.detectChanges();
    expect((await repository.findById('b'))?.favorite).toBe(false);
    expect(star()?.getAttribute('aria-pressed')).toBe('false');
  });

  describe('sharing (F-22)', () => {
    it('shows the card as a QR code with the shared details', async () => {
      const renderer = new BwipBarcodeRenderer();
      const toSvg = vi.spyOn(renderer, 'toSvg');
      const element = await show('plain', renderer);
      sheetRole = 'qrCode';

      element.querySelector<HTMLElement>('[data-testid="share"]')?.click();
      await vi.waitFor(() => expect(fixture.componentInstance.shareQr()).toBeDefined());

      const [type, text] = toSvg.mock.calls.at(-1)!;
      expect(type).toBe('QR_CODE');
      expect(JSON.parse(text)).toEqual(
        expect.objectContaining({ format: 'mycards-card', card: expect.objectContaining({ storeName: 'Pharmacy' }) }),
      );
    });

    it('sends the card as a file', async () => {
      await show('plain');
      sheetRole = 'file';

      await fixture.componentInstance.shareCard(fixture.componentInstance.card()!);

      expect(files.share).toHaveBeenCalledWith(expect.objectContaining({ name: 'mycards-card-Pharmacy.zip' }));
    });

    it('offers the file when the card does not fit into a QR code', async () => {
      const renderer = new BwipBarcodeRenderer();
      await show('plain', renderer);
      vi.spyOn(renderer, 'toSvg').mockRejectedValue(new Error('too long'));
      sheetRole = 'qrCode';
      alertRole = 'file';

      await fixture.componentInstance.shareCard(fixture.componentInstance.card()!);

      expect(alerts.create).toHaveBeenCalledWith(expect.objectContaining({ header: 'Too much data for a QR code' }));
      expect(fixture.componentInstance.shareQr()).toBeUndefined();
      expect(files.share).toHaveBeenCalled();
    });

    it('tells the user when sharing fails', async () => {
      await show('plain');
      files.share.mockRejectedValueOnce(new Error('no app'));
      sheetRole = 'file';

      await fixture.componentInstance.shareCard(fixture.componentInstance.card()!);

      expect(toasts.create).toHaveBeenCalledWith(expect.objectContaining({ message: 'The card could not be shared.' }));
    });
  });

  describe('swiping between cards', () => {
    const swipe = (deltaX: number, deltaY = 0, velocityX = 0): Promise<void> =>
      fixture.componentInstance.onSwipe({ deltaX, deltaY, velocityX });
    const position = (element: HTMLElement): string | null | undefined =>
      element.querySelector('[data-testid="position"]')?.textContent;

    beforeEach(() => {
      repository = new InMemoryCardRepository([
        aCard({ id: 'a', storeName: 'A', sortOrder: 0 }),
        aCard({ id: 'b', storeName: 'B', sortOrder: 1 }),
        aCard({ id: 'c', storeName: 'C', sortOrder: 2 }),
        aCard({ id: 'f', storeName: 'F', sortOrder: 0, favorite: true }),
      ]);
    });

    it('shows the next card on a left swipe and the previous one on a right swipe, replacing the page', async () => {
      const element = await show('a');
      expect(position(element)).toBe('Card 2 of 4. Swipe left or right for the next card.');

      await swipe(-80);
      expect(nav.navigateForward).toHaveBeenLastCalledWith(['/cards', 'b'], {
        replaceUrl: true,
        animationDirection: 'forward',
      });

      await swipe(80);
      expect(nav.navigateForward).toHaveBeenLastCalledWith(['/cards', 'f'], {
        replaceUrl: true,
        animationDirection: 'back',
      });
    });

    it('stops at the first and the last card', async () => {
      await show('f');
      await swipe(80);
      TestBed.resetTestingModule();
      await show('c');
      await swipe(-80);

      expect(nav.navigateForward).not.toHaveBeenCalled();
    });

    it('accepts a short fast swipe, but ignores short slow and mainly vertical moves', async () => {
      await show('a');
      await swipe(-30, 0, 0.1);
      await swipe(-80, 120);
      expect(nav.navigateForward).not.toHaveBeenCalled();

      await swipe(-30, 0, -0.5);
      expect(nav.navigateForward).toHaveBeenCalledWith(['/cards', 'b'], expect.anything());
    });

    it('follows the list as shown, with search and tag filter', async () => {
      const element = await show('c', undefined, 'c');

      expect(position(element)).toBeUndefined();
      await swipe(-80);
      await swipe(80);
      expect(nav.navigateForward).not.toHaveBeenCalled();
    });

    it('uses all cards when the card no longer matches the filter', async () => {
      const element = await show('b', undefined, 'zzz');

      expect(position(element)).toContain('Card 3 of 4');
    });
  });

  it('does not swipe and shows no position when swiping is turned off in the settings', async () => {
    repository = new InMemoryCardRepository([aCard({ id: 'a', sortOrder: 0 }), aCard({ id: 'b', sortOrder: 1 })]);
    swipeSetting = false;
    const element = await show('a');

    await fixture.componentInstance.onSwipe({ deltaX: -80, deltaY: 0, velocityX: 0 });

    expect(element.querySelector('[data-testid="position"]')).toBeNull();
    expect(nav.navigateForward).not.toHaveBeenCalled();
  });
});
