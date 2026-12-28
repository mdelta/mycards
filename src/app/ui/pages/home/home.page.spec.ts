import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { ActionSheetController, AlertController, ToastController } from '@ionic/angular';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Subject } from 'rxjs';
import type { Mock } from 'vitest';

import en from '../../../../assets/i18n/en.json';
import { aCard } from '../../../../testing/card-builder';
import { InMemoryCardRepository } from '../../../../testing/in-memory-card-repository';
import { InMemoryPhotoStore } from '../../../../testing/in-memory-photo-store';
import type { TagFilterMode } from '../../../domain/model/settings';
import type { BarcodeScanner } from '../../../domain/ports/barcode-scanner';
import { ScannerNotReadyError } from '../../../domain/ports/barcode-scanner';
import {
  BARCODE_SCANNER,
  CARD_REPOSITORY,
  PHOTO_STORE,
  SETTINGS_STORE,
  cardServiceProvider,
  cardShareServiceProvider,
} from '../../../infrastructure/providers';
import { CardListFilter } from '../../state/card-list-filter';
import { TourService } from '../../tour/tour.service';

import { HomePage } from './home.page';

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;
  let scanner: { available: boolean; scan: Mock<BarcodeScanner['scan']> };
  let tour: { events: Subject<string>; deleteLeftover: Mock; startIfNew: Mock };
  const toast = { present: vi.fn() };
  const toasts = { create: vi.fn(async () => toast) };
  let sheetRole: string | undefined;
  const actionSheets = {
    create: vi.fn(async (_options: { header: string; buttons: { text: string; role: string }[] }) => ({
      present: async () => undefined,
      onDidDismiss: async () => ({ role: sheetRole }),
    })),
  };

  let alertRole: string | undefined;
  const alerts = {
    create: vi.fn(async (_options: { header: string; buttons: { text: string; role: string }[] }) => ({
      present: async () => undefined,
      onDidDismiss: async () => ({ role: alertRole }),
    })),
  };

  let tagFilterMode: TagFilterMode;

  beforeEach(() => {
    tagFilterMode = 'single';
    tour = {
      events: new Subject<string>(),
      deleteLeftover: vi.fn(async () => undefined),
      startIfNew: vi.fn(async () => undefined),
    };
    scanner = { available: false, scan: vi.fn<BarcodeScanner['scan']>() };
    sheetRole = undefined;
    alertRole = undefined;
    vi.clearAllMocks();
  });

  async function render(repository: InMemoryCardRepository): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [
        HomePage,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
      providers: [
        provideRouter([]),
        { provide: CARD_REPOSITORY, useValue: repository },
        cardServiceProvider(),
        { provide: BARCODE_SCANNER, useValue: scanner satisfies BarcodeScanner },
        { provide: ToastController, useValue: toasts },
        { provide: ActionSheetController, useValue: actionSheets },
        { provide: AlertController, useValue: alerts },
        { provide: PHOTO_STORE, useValue: new InMemoryPhotoStore() },
        cardShareServiceProvider(),
        { provide: SETTINGS_STORE, useValue: { tagFilterMode: async () => tagFilterMode } },
        { provide: TourService, useValue: tour },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(HomePage);
    await fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('starts the tour when there are no cards', async () => {
    await render(new InMemoryCardRepository());

    expect(tour.deleteLeftover).toHaveBeenCalled();
    expect(tour.startIfNew).toHaveBeenCalled();
  });

  it('does not start the tour when there are cards', async () => {
    const repository = new InMemoryCardRepository();
    await repository.save(aCard({ id: 'a', storeName: 'Bakery' }));
    await render(repository);

    expect(tour.startIfNew).not.toHaveBeenCalled();
  });

  it('reloads the cards when the tour adds or deletes its sample card', async () => {
    const repository = new InMemoryCardRepository();
    const element = await render(repository);
    await repository.save(aCard({ id: 'sample', storeName: 'Sample card' }));

    tour.events.next('cards');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(storeNames(element)).toEqual(['Sample card']);
    });
  });

  it('opens the backup page when the tour ends with "Import"', async () => {
    await render(new InMemoryCardRepository());
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    tour.events.next('import');

    expect(navigate).toHaveBeenCalledWith(['/backup']);
  });

  const storeNames = (element: HTMLElement): string[] =>
    [...element.querySelectorAll('[data-testid="card-item"] h2')].map((h) => h.textContent ?? '');

  it('shows the empty state when there are no cards', async () => {
    const element = await render(new InMemoryCardRepository());

    expect(element.querySelector('#container')?.textContent).toContain('No cards yet.');
    expect(element.querySelector('ion-searchbar')).toBeNull();
  });

  it('links to export and import', async () => {
    const element = await render(new InMemoryCardRepository());

    expect(element.querySelector('ion-button[routerLink="/backup"]')?.getAttribute('aria-label')).toBe(
      'Export and import',
    );
  });

  it('lists cards favorites first, then by store name', async () => {
    const element = await render(
      new InMemoryCardRepository([
        aCard({ id: '1', storeName: 'Beta' }),
        aCard({ id: '2', storeName: 'alpha' }),
        aCard({ id: '3', storeName: 'Zeta', favorite: true }),
      ]),
    );

    expect(storeNames(element)).toEqual(['Zeta', 'alpha', 'Beta']);
    expect(element.querySelectorAll('ion-icon[name="star"]')).toHaveLength(1);
    expect(element.querySelector('#container')).toBeNull();
  });

  it('filters the list by the search query', async () => {
    const element = await render(
      new InMemoryCardRepository([aCard({ id: '1', storeName: 'Bakery' }), aCard({ id: '2', storeName: 'Pharmacy' })]),
    );

    fixture.componentInstance.onSearch(new CustomEvent('ionInput', { detail: { value: 'bak' } }));
    fixture.detectChanges();
    expect(storeNames(element)).toEqual(['Bakery']);

    fixture.componentInstance.onSearch(new CustomEvent('ionInput', { detail: { value: 'xyz' } }));
    fixture.detectChanges();
    expect(element.textContent).toContain('No cards match your search.');

    fixture.componentInstance.onSearch(new CustomEvent('ionInput', { detail: { value: null } }));
    fixture.detectChanges();
    expect(storeNames(element)).toHaveLength(2);
  });

  describe('adding a card', () => {
    it('has no scan button in the toolbar', async () => {
      scanner.available = true;
      const element = await render(new InMemoryCardRepository());

      expect(element.querySelector('ion-toolbar ion-icon[name="scan-outline"]')).toBeNull();
    });

    it('opens the empty editor directly where no scanner is available', async () => {
      await render(new InMemoryCardRepository());
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      await fixture.componentInstance.add();

      expect(actionSheets.create).not.toHaveBeenCalled();
      expect(navigate).toHaveBeenCalledWith(['/cards/new']);
    });

    it('asks whether to scan or to enter the card manually', async () => {
      scanner.available = true;
      await render(new InMemoryCardRepository());

      await fixture.componentInstance.add();

      const options = actionSheets.create.mock.lastCall?.[0];
      expect(options?.header).toBe('Add card');
      expect(options?.buttons.map((b) => b.text)).toEqual(['Scan barcode', 'Enter manually', 'Cancel']);
    });

    it('opens the empty editor when "Enter manually" is chosen', async () => {
      scanner.available = true;
      sheetRole = 'manual';
      await render(new InMemoryCardRepository());
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      await fixture.componentInstance.add();

      expect(scanner.scan).not.toHaveBeenCalled();
      expect(navigate).toHaveBeenCalledWith(['/cards/new']);
    });

    it('does nothing when the choice is cancelled', async () => {
      scanner.available = true;
      sheetRole = 'cancel';
      await render(new InMemoryCardRepository());
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');

      await fixture.componentInstance.add();

      expect(scanner.scan).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });

    it('scans and opens the editor pre-filled with the barcode when "Scan barcode" is chosen', async () => {
      scanner.available = true;
      sheetRole = 'scan';
      scanner.scan.mockResolvedValue({ type: 'EAN_13', value: '5901234123457' });
      await render(new InMemoryCardRepository());
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      await fixture.componentInstance.add();

      expect(navigate).toHaveBeenCalledWith(['/cards/new'], {
        queryParams: { scannedType: 'EAN_13', scannedValue: '5901234123457' },
      });
    });

    describe('receiving a shared card (F-22)', () => {
      const shareQr = (card: object): string => JSON.stringify({ format: 'mycards-card', version: 1, card });

      it('asks to add a scanned shared card and opens it', async () => {
        scanner.scan.mockResolvedValue({ type: 'QR_CODE', value: shareQr({ storeName: 'Bäcker', cardId: '7' }) });
        alertRole = 'add';
        const repository = new InMemoryCardRepository();
        await render(repository);
        const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

        await fixture.componentInstance.scan();

        expect(alerts.create.mock.calls[0][0]).toEqual(expect.objectContaining({ header: 'Add shared card?' }));
        const [card] = await repository.findAll();
        expect(card.storeName).toBe('Bäcker');
        expect(navigate).toHaveBeenCalledWith(['/cards', card.id]);
      });

      it('offers "Replace" and "Add copy" for the same card and replaces it', async () => {
        scanner.scan.mockResolvedValue({ type: 'QR_CODE', value: shareQr({ storeName: 'Shared', cardId: '7' }) });
        alertRole = 'replace';
        const repository = new InMemoryCardRepository([
          aCard({ id: 'mine', storeName: 'Mine', cardId: '7', favorite: true }),
        ]);
        await render(repository);
        vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

        await fixture.componentInstance.scan();

        const { header, buttons } = alerts.create.mock.calls[0][0];
        expect(header).toBe('You already have this card');
        expect(buttons.map((button) => button.text)).toEqual(['Cancel', 'Add copy', 'Replace']);
        expect(await repository.findAll()).toEqual([
          expect.objectContaining({ id: 'mine', storeName: 'Shared', favorite: true }),
        ]);
      });

      it('changes nothing when cancelled', async () => {
        scanner.scan.mockResolvedValue({ type: 'QR_CODE', value: shareQr({ storeName: 'Shared', cardId: '7' }) });
        const repository = new InMemoryCardRepository();
        await render(repository);
        const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');

        await fixture.componentInstance.scan();

        expect(await repository.findAll()).toEqual([]);
        expect(navigate).not.toHaveBeenCalled();
      });

      it.each([
        [{ format: 'mycards-card', version: 2, card: {} }, 'newer version of MyCards'],
        [{ format: 'mycards-card', version: 1, card: { cardId: '7' } }, 'could not be read'],
      ])('tells the user when a shared card cannot be read (%j)', async (document, message) => {
        scanner.scan.mockResolvedValue({ type: 'QR_CODE', value: JSON.stringify(document) });
        await render(new InMemoryCardRepository());
        const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');

        await fixture.componentInstance.scan();

        expect(toasts.create).toHaveBeenCalledWith(
          expect.objectContaining({ message: expect.stringContaining(message) }),
        );
        expect(navigate).not.toHaveBeenCalled();
      });

      it('opens the editor for an ordinary QR code', async () => {
        scanner.scan.mockResolvedValue({ type: 'QR_CODE', value: '{"format":"other"}' });
        await render(new InMemoryCardRepository());
        const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

        await fixture.componentInstance.scan();

        expect(navigate).toHaveBeenCalledWith(['/cards/new'], {
          queryParams: { scannedType: 'QR_CODE', scannedValue: '{"format":"other"}' },
        });
      });
    });

    it('stays on the list when the scan is cancelled', async () => {
      scanner.scan.mockResolvedValue(undefined);
      await render(new InMemoryCardRepository());
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');

      await fixture.componentInstance.scan();

      expect(navigate).not.toHaveBeenCalled();
      expect(toasts.create).not.toHaveBeenCalled();
    });

    it.each([
      [new ScannerNotReadyError(), 'The scanner is being downloaded. Try again in a moment.'],
      [new Error('boom'), 'Scanning failed. Try again or add the card manually.'],
    ])('shows a message when scanning fails (%s)', async (error, message) => {
      scanner.scan.mockRejectedValue(error);
      await render(new InMemoryCardRepository());

      await fixture.componentInstance.scan();

      expect(toasts.create).toHaveBeenCalledWith({ message, duration: 4000 });
      expect(toast.present).toHaveBeenCalled();
    });
  });

  describe('tags', () => {
    const repositoryWithTags = (): InMemoryCardRepository =>
      new InMemoryCardRepository(
        [
          aCard({ id: 'a', storeName: 'Bakery', tagIds: ['t1'] }),
          aCard({ id: 'b', storeName: 'Cinema', tagIds: ['t2'], icon: 'film', color: '#C62828' }),
        ],
        [
          { id: 't1', name: 'Food' },
          { id: 't2', name: 'Fun' },
        ],
      );

    it('filters the list by a tag and clears the filter on a second tap', async () => {
      const element = await render(repositoryWithTags());
      const chips = [...element.querySelectorAll<HTMLElement>('[data-testid="tag-filter"]')];
      expect(chips.map((chip) => chip.textContent?.trim())).toEqual(['Food', 'Fun']);

      chips[1].click();
      fixture.detectChanges();

      expect(storeNames(element)).toEqual(['Cinema']);
      expect(chips[1].getAttribute('aria-pressed')).toBe('true');

      chips[1].click();
      fixture.detectChanges();

      expect(storeNames(element)).toEqual(['Bakery', 'Cinema']);
    });

    it('switches to the tapped tag when filtering by one tag', async () => {
      tagFilterMode = 'single';
      const element = await render(repositoryWithTags());
      const chips = [...element.querySelectorAll<HTMLElement>('[data-testid="tag-filter"]')];

      chips[0].click();
      chips[1].click();
      fixture.detectChanges();

      expect(storeNames(element)).toEqual(['Cinema']);
      expect(chips.map((chip) => chip.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    });

    it('shows only cards with all selected tags when filtering by several tags', async () => {
      tagFilterMode = 'all';
      const element = await render(
        new InMemoryCardRepository(
          [
            aCard({ id: 'a', storeName: 'Bakery', tagIds: ['t1'] }),
            aCard({ id: 'b', storeName: 'Cinema', tagIds: ['t2'] }),
            aCard({ id: 'c', storeName: 'Dinner show', tagIds: ['t2', 't1'] }),
          ],
          [
            { id: 't1', name: 'Food' },
            { id: 't2', name: 'Fun' },
          ],
        ),
      );
      const chips = [...element.querySelectorAll<HTMLElement>('[data-testid="tag-filter"]')];

      chips[0].click();
      fixture.detectChanges();
      expect(storeNames(element)).toEqual(['Bakery', 'Dinner show']);

      chips[1].click();
      fixture.detectChanges();
      expect(storeNames(element)).toEqual(['Dinner show']);
      expect(chips.map((chip) => chip.getAttribute('aria-pressed'))).toEqual(['true', 'true']);

      chips[0].click();
      fixture.detectChanges();
      expect(storeNames(element)).toEqual(['Cinema', 'Dinner show']);
    });

    it('shows no tag bar without tags', async () => {
      const element = await render(new InMemoryCardRepository([aCard()]));

      expect(element.querySelector('[data-testid="tag-filter"]')).toBeNull();
    });

    it('shows each card with its avatar', async () => {
      const element = await render(repositoryWithTags());
      const avatars = [...element.querySelectorAll('app-card-avatar')];

      expect(avatars[0].textContent?.trim()).toBe('B');
      expect(avatars[1].querySelector('ion-icon')).not.toBeNull();
    });
  });

  describe('manual order', () => {
    const cards = (): InMemoryCardRepository =>
      new InMemoryCardRepository([
        aCard({ id: 'a', storeName: 'A', sortOrder: 0 }),
        aCard({ id: 'b', storeName: 'B', sortOrder: 1 }),
        aCard({ id: 'c', storeName: 'C', sortOrder: 2 }),
        aCard({ id: 'f', storeName: 'F', sortOrder: 0, favorite: true }),
      ]);
    const sortNames = (element: HTMLElement): string[] =>
      [...element.querySelectorAll('[data-testid="sort-item"] h2')].map((h) => h.textContent ?? '');
    const reorderEvent = (move: (list: unknown[]) => unknown[]) =>
      ({ detail: { complete: (list: unknown[]) => move(list) } }) as never;

    it('shows the cards in manual order', async () => {
      expect(storeNames(await render(cards()))).toEqual(['F', 'A', 'B', 'C']);
    });

    it('sort mode clears the filters and shows favorites and other cards as separate groups', async () => {
      const element = await render(cards());
      const filter = TestBed.inject(CardListFilter);
      filter.query.set('b');
      fixture.detectChanges();

      (element.querySelector('[data-testid="sort"]') as HTMLElement).click();
      fixture.detectChanges();

      expect(filter.active).toBe(false);
      expect(element.querySelector('ion-searchbar')).toBeNull();
      expect(element.querySelector('ion-fab')).toBeNull();
      expect([...element.querySelectorAll('ion-list-header')].map((h) => h.textContent)).toEqual([
        'Favorites',
        'Other cards',
      ]);
      expect(element.querySelectorAll('ion-reorder-group')).toHaveLength(2);
      expect(sortNames(element)).toEqual(['F', 'A', 'B', 'C']);

      (element.querySelector('[data-testid="sort-done"]') as HTMLElement).click();
      fixture.detectChanges();
      expect(storeNames(element)).toEqual(['F', 'A', 'B', 'C']);
    });

    it('stores the new order of a group after a drag', async () => {
      const repository = cards();
      const element = await render(repository);
      fixture.componentInstance.startSorting();
      const others = fixture.componentInstance.otherCards();

      await fixture.componentInstance.reorder(
        others,
        reorderEvent(([a, b, c]) => [c, a, b]),
      );
      fixture.detectChanges();

      expect(sortNames(element)).toEqual(['F', 'C', 'A', 'B']);
      const stored = (await repository.findAll()).sort((x, y) => x.sortOrder - y.sortOrder);
      expect(stored.filter((card) => !card.favorite).map((card) => card.id)).toEqual(['c', 'a', 'b']);
    });

    it('ignores a drop at the same place', async () => {
      const repository = cards();
      const saveAll = vi.spyOn(repository, 'saveAll');
      await render(repository);

      await fixture.componentInstance.reorder(
        fixture.componentInstance.otherCards(),
        reorderEvent((list) => list),
      );

      expect(saveAll).not.toHaveBeenCalled();
    });

    it('reloads the list and tells the user when the order cannot be saved', async () => {
      const repository = cards();
      vi.spyOn(repository, 'saveAll').mockRejectedValueOnce(new Error('disk full'));
      await render(repository);

      await fixture.componentInstance.reorder(
        fixture.componentInstance.otherCards(),
        reorderEvent(([a, b, c]) => [c, a, b]),
      );

      expect(fixture.componentInstance.otherCards().map((card) => card.id)).toEqual(['a', 'b', 'c']);
      expect(toasts.create).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'The new order could not be saved.' }),
      );
    });

    it('hides the sort button with fewer than two cards', async () => {
      const element = await render(new InMemoryCardRepository([aCard()]));

      expect(element.querySelector('[data-testid="sort"]')).toBeNull();
    });
  });
});
