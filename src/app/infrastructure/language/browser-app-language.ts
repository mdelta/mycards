import type { PreferencesPlugin } from '@capacitor/preferences';

import type { Language } from '../../domain/model/settings';
import { LANGUAGES } from '../../domain/model/settings';
import type { AppLanguage } from '../../domain/ports/app-language';

const LANGUAGE_KEY = 'language';

/** Browser build: the setting is kept with the other settings; "System default" is the browser language. */
export class BrowserAppLanguage implements AppLanguage {
  constructor(
    private readonly preferences: Pick<PreferencesPlugin, 'get' | 'set'>,
    private readonly navigator: Pick<Navigator, 'languages'>,
  ) {}

  async get(): Promise<{ choice: Language; system: readonly string[] }> {
    const { value } = await this.preferences.get({ key: LANGUAGE_KEY });
    return { choice: LANGUAGES.find((language) => language === value) ?? 'system', system: this.navigator.languages };
  }

  async set(choice: Language): Promise<void> {
    await this.preferences.set({ key: LANGUAGE_KEY, value: choice });
  }
}
