import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NavController, Platform } from '@ionic/angular';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../assets/i18n/en.json';
import { aCard } from '../../../testing/card-builder';
import { InMemoryCardRepository } from '../../../testing/in-memory-card-repository';
import { CARD_REPOSITORY, SETTINGS_STORE, cardServiceProvider } from '../../infrastructure/providers';

import type { TourEvent } from './tour.service';
import { TOUR_STEPS, TourService } from './tour.service';

describe('TourService', () => {
  let repository: InMemoryCardRepository;
  let settings: { started: boolean; sample?: string };
  let router: { url: string };
  let nav: { navigateRoot: ReturnType<typeof vi.fn>; navigateForward: ReturnType<typeof vi.fn> };
  let onBack: (() => void) | undefined;
  let tour: TourService;
  let events: TourEvent[];

  /** A visible button for every tip, as the pages would show it. */
  function addTargets(): void {
    for (const step of TOUR_STEPS) {
      if (step.target) {
        const button = document.createElement('button');
        button.dataset['tour'] = step.target;
        button.getBoundingClientRect = () => ({ top: 10, left: 20, width: 40, height: 30 }) as DOMRect;
        button.scrollIntoView = () => undefined;
        document.body.append(button);
      }
    }
  }

  beforeEach(() => {
    document.body.querySelectorAll('[data-tour]').forEach((element) => element.remove());
    repository = new InMemoryCardRepository();
    settings = { started: false };
    router = { url: '/home' };
    const go = async (url: string | string[]) => {
      router.url = Array.isArray(url) ? url.join('/').replace('//', '/') : url;
      return true;
    };
    nav = { navigateRoot: vi.fn(go), navigateForward: vi.fn(go) };
    onBack = undefined;
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
          preloadLangs: true,
        }),
      ],
      providers: [
        { provide: CARD_REPOSITORY, useValue: repository },
        cardServiceProvider(),
        {
          provide: SETTINGS_STORE,
          useValue: {
            tourStarted: async () => settings.started,
            setTourStarted: async () => {
              settings.started = true;
            },
            tourSampleCard: async () => settings.sample,
            setTourSampleCard: async (id: string | undefined) => {
              settings.sample = id;
            },
          },
        },
        { provide: Router, useValue: router },
        { provide: NavController, useValue: nav },
        {
          provide: Platform,
          useValue: {
            backButton: {
              subscribeWithPriority: (_priority: number, handler: () => void) => {
                onBack = handler;
                return { unsubscribe: () => (onBack = undefined) };
              },
            },
          },
        },
      ],
    });
    tour = TestBed.inject(TourService);
    events = [];
    tour.events.subscribe((event) => events.push(event));
    addTargets();
  });

  it('adds a sample card with a tag and points at "+" first', async () => {
    await tour.start();

    const cards = await repository.findAll();
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ storeName: 'Sample card', cardId: '1234567890128', barcodeType: 'EAN_13' });
    expect((await repository.findAllTags()).map((tag) => tag.name)).toEqual(['Sample']);
    expect(settings).toEqual({ started: true, sample: cards[0].id });
    expect(tour.tip()).toEqual({ key: 'add', index: 0, count: 7, rect: { top: 10, left: 20, width: 40, height: 30 } });
    expect(events).toEqual(['cards']);
  });

  it('opens the sample card and its editor for their tips', async () => {
    await tour.start();
    const id = settings.sample;

    await tour.next();
    await tour.next();
    expect(tour.tip()?.key).toBe('show');
    expect(router.url).toBe(`/cards/${id}`);

    await tour.next();
    expect(tour.tip()?.key).toBe('tags');
    expect(router.url).toBe(`/cards/${id}/edit`);
  });

  it('deletes the sample card before the last tip', async () => {
    await tour.start();
    for (let i = 1; i < TOUR_STEPS.length; i++) {
      await tour.next();
    }

    expect(tour.tip()).toEqual({ key: 'done', index: 6, count: 7, rect: undefined });
    expect(router.url).toBe('/home');
    expect(await repository.findAll()).toEqual([]);
    expect(await repository.findAllTags()).toEqual([]);
    expect(settings.sample).toBeUndefined();
  });

  it('ends at any tip, deletes the sample card and goes back to the card list', async () => {
    await tour.start();
    await tour.next();
    await tour.next();

    await tour.end();

    expect(tour.active()).toBe(false);
    expect(tour.tip()).toBeUndefined();
    expect(await repository.findAll()).toEqual([]);
    expect(settings.sample).toBeUndefined();
    expect(nav.navigateRoot).toHaveBeenLastCalledWith(['/home']);
  });

  it('ends with Back', async () => {
    await tour.start();

    onBack?.();
    await vi.waitFor(() => expect(tour.active()).toBe(false));
    await vi.waitFor(async () => expect(await repository.findAll()).toEqual([]));
    expect(onBack).toBeUndefined();
  });

  it('deletes the sample card when Back ends the tour while it is being added', async () => {
    const settingsStore = TestBed.inject(SETTINGS_STORE);
    const setStarted = settingsStore.setTourStarted;
    settingsStore.setTourStarted = async () => {
      await setStarted();
      onBack?.();
    };

    await tour.start();

    expect(tour.active()).toBe(false);
    expect(await repository.findAll()).toEqual([]);
    expect(settings.sample).toBeUndefined();
  });

  it('passes the choice of the last tip to the card list', async () => {
    await tour.start();

    await tour.end('import');

    expect(events.at(-1)).toBe('import');
  });

  it('starts by itself only once', async () => {
    settings.started = true;

    await tour.startIfNew();

    expect(tour.active()).toBe(false);
    expect(await repository.findAll()).toEqual([]);
  });

  it("keeps the user's own tag", async () => {
    await repository.saveTag({ id: 'own', name: 'Sample' });
    await repository.save(aCard({ id: 'mine', tagIds: ['own'] }));

    await tour.start();
    await tour.end();

    expect((await repository.findAll()).map((card) => card.id)).toEqual(['mine']);
    expect(await repository.findAllTags()).toEqual([{ id: 'own', name: 'Sample' }]);
  });

  it('deletes a sample card left over from an interrupted tour', async () => {
    await repository.save(aCard({ id: 'sample' }));
    settings.sample = 'sample';

    await tour.deleteLeftover();

    expect(await repository.findAll()).toEqual([]);
    expect(settings.sample).toBeUndefined();
  });

  it('shows a tip in the middle when its button is missing', async () => {
    document.body.querySelector('[data-tour="add"]')?.remove();
    vi.useFakeTimers();
    try {
      const started = tour.start();
      await vi.runAllTimersAsync();
      await started;
    } finally {
      vi.useRealTimers();
    }

    expect(tour.tip()).toEqual({ key: 'add', index: 0, count: 7, rect: undefined });
  });
});
