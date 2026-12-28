import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';

import de from '../../assets/i18n/de.json';
import en from '../../assets/i18n/en.json';
import type { Language } from '../domain/model/settings';
import { APP_LANGUAGE } from '../infrastructure/providers';

import { LanguageService } from './language.service';

describe('LanguageService', () => {
  let choice: Language;
  let system: string[];
  let fail: boolean;
  const appLanguage = {
    get: vi.fn(async () => {
      if (fail) {
        throw new Error('no plugin');
      }
      return { choice, system };
    }),
    set: vi.fn(async (value: Language) => {
      choice = value;
    }),
  };

  beforeEach(() => {
    choice = 'system';
    system = ['de-DE'];
    fail = false;
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en, de },
          translocoConfig: { availableLangs: ['en', 'de'], defaultLang: 'en' },
        }),
      ],
      providers: [{ provide: APP_LANGUAGE, useValue: appLanguage }],
    });
  });

  const service = () => TestBed.inject(LanguageService);
  const text = () => TestBed.inject(TranslocoService).translate('settings.title');

  it('follows the phone language by default', async () => {
    await service().init();

    expect(service().choice()).toBe('system');
    expect(service().active()).toBe('de');
    expect(text()).toBe('Einstellungen');
    expect(document.documentElement.lang).toBe('de');
  });

  it('uses the chosen language over the phone language', async () => {
    choice = 'en';
    await service().init();

    expect(service().active()).toBe('en');
    expect(text()).toBe('Settings');
  });

  it('stores a new choice and switches at once', async () => {
    await service().init();

    await service().set('en');

    expect(appLanguage.set).toHaveBeenCalledWith('en');
    expect(service().choice()).toBe('en');
    expect(text()).toBe('Settings');
  });

  it('picks up a change made in Android settings when read again', async () => {
    await service().init();
    choice = 'en';

    await service().init();

    expect(service().active()).toBe('en');
  });

  it('stays in English when the setting cannot be read', async () => {
    fail = true;
    await service().init();

    expect(service().active()).toBe('en');
    expect(text()).toBe('Settings');
  });
});
