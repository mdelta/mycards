import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActionSheetController, AlertController, ToastController } from '@ionic/angular';
import { TranslocoTestingModule } from '@jsverse/transloco';

import de from '../../../../assets/i18n/de.json';
import en from '../../../../assets/i18n/en.json';
import type { CardPhotos, Language, TagFilterMode, Theme } from '../../../domain/model/settings';
import type { TelemetryConsent } from '../../../domain/model/telemetry';
import {
  APP_INFO,
  APP_LANGUAGE,
  EXTERNAL_LAUNCHER,
  LOCK_SCREEN,
  SETTINGS_STORE,
  TELEMETRY,
} from '../../../infrastructure/providers';
import { CardListFilter } from '../../state/card-list-filter';
import { TourService } from '../../tour/tour.service';

import { MANUAL_URL, SOURCE_CODE_URL, SettingsPage } from './settings.page';

describe('SettingsPage', () => {
  const tour = { start: vi.fn(async () => undefined) };
  let fixture: ComponentFixture<SettingsPage>;
  let stored: Theme;
  let swipe: boolean;
  let photos: CardPhotos;
  let tagMode: TagFilterMode;
  let version: string | undefined;
  const launcher = { open: vi.fn(async (_url: string) => true) };
  const toastController = { create: vi.fn(async () => ({ present: vi.fn() })) };
  let alertRole: string;
  let sheetRole: string;
  const actionSheetController = {
    create: vi.fn(async () => ({ present: vi.fn(), onDidDismiss: async () => ({ role: sheetRole }) })),
  };
  const alertController = {
    create: vi.fn(async () => ({ present: vi.fn(), onDidDismiss: async () => ({ role: alertRole }) })),
  };
  let telemetry: {
    available: boolean;
    consent: () => Promise<TelemetryConsent>;
    setConsent: ReturnType<typeof vi.fn>;
  };
  let lockScreen: { available: boolean; requestAddTile: ReturnType<typeof vi.fn> };
  let language: Language;
  const appLanguage = {
    get: async () => ({ choice: language, system: ['en-US'] }),
    set: vi.fn(async (choice: Language) => {
      language = choice;
    }),
  };

  async function create(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [
        SettingsPage,
        TranslocoTestingModule.forRoot({
          langs: { en, de },
          translocoConfig: { availableLangs: ['en', 'de'], defaultLang: 'en', reRenderOnLangChange: true },
        }),
      ],
      providers: [
        provideRouter([]),
        {
          provide: SETTINGS_STORE,
          useValue: {
            theme: async () => stored,
            setTheme: async (t: Theme) => (stored = t),
            swipeBetweenCards: async () => swipe,
            setSwipeBetweenCards: async (enabled: boolean) => (swipe = enabled),
            cardPhotos: async () => photos,
            setCardPhotos: async (display: CardPhotos) => (photos = display),
            tagFilterMode: async () => tagMode,
            setTagFilterMode: async (mode: TagFilterMode) => (tagMode = mode),
          },
        },
        { provide: APP_INFO, useValue: { version: async () => version, androidVersion: async () => '14' } },
        { provide: ActionSheetController, useValue: actionSheetController },
        { provide: EXTERNAL_LAUNCHER, useValue: launcher },
        { provide: ToastController, useValue: toastController },
        { provide: AlertController, useValue: alertController },
        { provide: TELEMETRY, useValue: telemetry },
        { provide: LOCK_SCREEN, useValue: lockScreen },
        { provide: APP_LANGUAGE, useValue: appLanguage },
        { provide: TourService, useValue: tour },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const text = (): string => fixture.nativeElement.textContent;
  const versionNote = (): string =>
    fixture.nativeElement.querySelector('[data-testid="app-version"]').textContent.trim();

  beforeEach(() => {
    vi.clearAllMocks();
    stored = 'system';
    swipe = true;
    photos = 'inline';
    tagMode = 'single';
    version = '1.0 (1)';
    alertRole = 'confirm';
    telemetry = {
      available: false,
      consent: async () => ({ crashReports: false, usageData: true }),
      setConsent: vi.fn(async () => undefined),
    };
    lockScreen = { available: false, requestAddTile: vi.fn(async () => 'added') };
    language = 'system';
  });

  const toggleEvent = (checked: boolean): CustomEvent<{ checked: boolean }> => {
    const event = new CustomEvent('ionChange', { detail: { checked } });
    Object.defineProperty(event, 'target', { value: { checked } });
    return event;
  };

  it('hides the report switches in builds without a DSN', async () => {
    await create();

    expect(text()).not.toContain('Send crash reports');
    expect(text()).not.toContain('Sent data');
  });

  it('shows the report switches with the stored consent', async () => {
    telemetry.available = true;
    await create();

    expect(text()).toContain('Send crash reports');
    expect(text()).toContain('Send usage data');
    expect(text()).toContain('Sent data');
    const toggles = fixture.nativeElement.querySelectorAll('ion-toggle:not([data-testid="swipe-between-cards"])');
    expect([...toggles].map((t: HTMLIonToggleElement) => t.checked)).toEqual([false, true]);
  });

  it('turns a switch on only after the user confirms the listed data', async () => {
    telemetry.available = true;
    await create();

    await fixture.componentInstance.onConsent('crashReports', toggleEvent(true));

    expect(alertController.create).toHaveBeenCalledWith(
      expect.objectContaining({
        header: 'Send crash reports?',
        message: expect.stringContaining('No card content and no IP address are sent.'),
      }),
    );
    expect(telemetry.setConsent).toHaveBeenCalledWith({ crashReports: true, usageData: true });
  });

  it('leaves a switch off when the user cancels', async () => {
    telemetry.available = true;
    alertRole = 'cancel';
    await create();
    const event = toggleEvent(true);

    await fixture.componentInstance.onConsent('crashReports', event);

    expect((event.target as HTMLIonToggleElement).checked).toBe(false);
    expect(telemetry.setConsent).not.toHaveBeenCalled();
  });

  it('turns a switch off without asking', async () => {
    telemetry.available = true;
    await create();

    await fixture.componentInstance.onConsent('usageData', toggleEvent(false));

    expect(alertController.create).not.toHaveBeenCalled();
    expect(telemetry.setConsent).toHaveBeenCalledWith({ crashReports: false, usageData: false });
  });

  const headers = (): string[] =>
    [...fixture.nativeElement.querySelectorAll('ion-list-header')].map((h: HTMLElement) => h.textContent?.trim() ?? '');

  it('shows the groups in order, with lock screen and reports only where available', async () => {
    await create();
    expect(headers()).toEqual(['Appearance', 'Card list', 'Card screen', 'Privacy', 'Help', 'About']);

    TestBed.resetTestingModule();
    telemetry.available = true;
    lockScreen.available = true;
    await create();
    expect(headers()).toEqual(['Appearance', 'Card list', 'Card screen', 'Lock screen', 'Privacy', 'Help', 'About']);
    const order = ['Privacy', 'Send crash reports', 'Sent data', 'Privacy policy', 'Help'].map((label) =>
      text().indexOf(label),
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('lists theme, user manual, privacy policy, source code, licenses and version', async () => {
    await create();

    expect(fixture.nativeElement.querySelector('ion-select').label).toBe('Theme');
    for (const label of [
      'System default',
      'Light',
      'Dark',
      'User manual',
      'Privacy policy',
      'Source code',
      'Licenses',
    ]) {
      expect(text()).toContain(label);
    }
    expect(versionNote()).toBe('1.0 (1)');
  });

  it('says so when running in the browser', async () => {
    version = undefined;
    await create();

    expect(versionNote()).toBe('Browser version');
  });

  it('stores the chosen theme', async () => {
    await create();

    fixture.componentInstance.onTheme(new CustomEvent('ionChange', { detail: { value: 'dark' as Theme } }));
    await fixture.whenStable();

    expect(stored).toBe('dark');
    expect(fixture.componentInstance.themeService.theme()).toBe('dark');
    document.documentElement.classList.remove('ion-palette-dark');
  });

  it('offers system default, English and Deutsch and switches the texts to the chosen language', async () => {
    await create();

    const select = fixture.nativeElement.querySelector('[data-testid="language"]');
    expect(select.label).toBe('Language');
    expect([...select.querySelectorAll('ion-select-option')].map((o: Element) => o.textContent)).toEqual([
      'System default',
      'English',
      'Deutsch',
    ]);

    fixture.componentInstance.onLanguage(new CustomEvent('ionChange', { detail: { value: 'de' as Language } }));
    await vi.waitFor(() => expect(fixture.componentInstance.languageService.active()).toBe('de'));
    fixture.detectChanges();

    expect(appLanguage.set).toHaveBeenCalledWith('de');
    expect(select.label).toBe('Sprache');
    expect(document.documentElement.lang).toBe('de');
  });

  it('opens the user manual on GitHub Pages and reports when no app can open it', async () => {
    await create();

    await fixture.componentInstance.openManual();
    expect(launcher.open).toHaveBeenCalledWith(MANUAL_URL);
    expect(toastController.create).not.toHaveBeenCalled();

    launcher.open.mockResolvedValueOnce(false);
    await fixture.componentInstance.openManual();
    expect(toastController.create).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'No app found to open this link.' }),
    );
  });

  it('opens the source code and reports when no app can open it', async () => {
    await create();

    await fixture.componentInstance.openSourceCode();
    expect(launcher.open).toHaveBeenCalledWith(SOURCE_CODE_URL);
    expect(toastController.create).not.toHaveBeenCalled();

    launcher.open.mockResolvedValueOnce(false);
    await fixture.componentInstance.openSourceCode();
    expect(toastController.create).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'No app found to open this link.' }),
    );
  });

  it('hides the lock-screen tile button in the browser', async () => {
    await create();

    expect(fixture.nativeElement.querySelector('[data-testid="add-tile"]')).toBeNull();
  });

  it.each([
    ['added', 'Tile added to Quick Settings.'],
    ['alreadyAdded', 'The tile is already in Quick Settings.'],
    ['notAdded', 'Tile not added.'],
    ['failed', "Couldn't add the tile. Add it in Android's Quick Settings editor."],
  ])('asks Android to add the lock-screen tile and reports %s', async (result, message) => {
    lockScreen.available = true;
    lockScreen.requestAddTile.mockResolvedValue(result);
    await create();

    fixture.nativeElement.querySelector('[data-testid="add-tile"]').click();
    await fixture.whenStable();

    expect(lockScreen.requestAddTile).toHaveBeenCalled();
    expect(toastController.create).toHaveBeenCalledWith(expect.objectContaining({ message }));
  });

  it('switches swiping between cards, on by default', async () => {
    await create();
    const toggle = (): HTMLIonToggleElement =>
      fixture.nativeElement.querySelector('[data-testid="swipe-between-cards"]');
    expect(toggle().checked).toBe(true);
    expect(text()).toContain('Swipe between cards');

    await fixture.componentInstance.onSwipeBetweenCards(toggleEvent(false));
    fixture.detectChanges();

    expect(swipe).toBe(false);
    expect(toggle().checked).toBe(false);
  });

  it('chooses how the card screen shows front and back photos, in the card view by default', async () => {
    await create();
    const select = (): HTMLIonSelectElement => fixture.nativeElement.querySelector('[data-testid="card-photos"]');
    expect(select().value).toBe('inline');
    expect(select().label).toBe('Front and back photos');
    expect(text()).toContain('Show via button');

    await fixture.componentInstance.onCardPhotos(new CustomEvent('ionChange', { detail: { value: 'button' } }));
    fixture.detectChanges();

    expect(photos).toBe('button');
    expect(select().value).toBe('button');
  });

  it('chooses the tag filter of the card list, one tag by default, and clears the selected tags', async () => {
    await create();
    const select = (): HTMLIonSelectElement => fixture.nativeElement.querySelector('[data-testid="tag-filter-mode"]');
    expect(select().value).toBe('single');
    expect(select().label).toBe('Tag filter');
    const filter = TestBed.inject(CardListFilter);
    filter.tagIds.set(['t1']);

    await fixture.componentInstance.onTagFilterMode(new CustomEvent('ionChange', { detail: { value: 'all' } }));
    fixture.detectChanges();

    expect(tagMode).toBe('all');
    expect(select().value).toBe('all');
    expect(filter.tagIds()).toEqual([]);
  });

  it('contacts the developer by email with the versions filled in, or via GitHub issues', async () => {
    await create();
    expect(text()).toContain('Contact developer');

    sheetRole = 'email';
    await fixture.componentInstance.contact();
    const url = launcher.open.mock.lastCall?.[0] ?? '';
    expect(url).toMatch(/^mailto:app-mycards@orisian\.de\?subject=MyCards%20feedback&body=/);
    const body = decodeURIComponent(url.split('body=')[1]);
    expect(body).toContain('App version: 1.0 (1)\r\nAndroid version: 14');
    expect(body).not.toMatch(/[^\r]\n/);

    sheetRole = 'github';
    await fixture.componentInstance.contact();
    expect(launcher.open).toHaveBeenLastCalledWith('https://github.com/mdelta/mycards/issues');

    launcher.open.mockClear();
    sheetRole = 'cancel';
    await fixture.componentInstance.contact();
    expect(launcher.open).not.toHaveBeenCalled();
    expect(actionSheetController.create).toHaveBeenCalledWith(expect.objectContaining({ header: 'Contact developer' }));
  });

  it('opens MyCards in Google Play to rate it', async () => {
    await create();
    expect(text()).toContain('Rate MyCards');

    await fixture.componentInstance.rate();

    expect(launcher.open).toHaveBeenLastCalledWith(
      'https://play.google.com/store/apps/details?id=de.orisian.apps.mycards',
    );
  });

  it('starts the tour again from Help', async () => {
    await create();
    expect(text()).toContain('Show tour');

    await fixture.componentInstance.showTour();

    expect(tour.start).toHaveBeenCalled();
  });
});
