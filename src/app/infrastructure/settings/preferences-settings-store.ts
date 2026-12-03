import type { PreferencesPlugin } from '@capacitor/preferences';

import type { CardPhotos, Theme } from '../../domain/model/settings';
import { CARD_PHOTOS, THEMES } from '../../domain/model/settings';
import type { SettingsStore } from '../../domain/ports/settings-store';

const THEME_KEY = 'theme';
const SWIPE_KEY = 'swipeBetweenCards';
const PHOTOS_KEY = 'cardPhotos';

/** Settings in Android's SharedPreferences (localStorage in the browser) via `@capacitor/preferences`. */
export class PreferencesSettingsStore implements SettingsStore {
  constructor(private readonly preferences: Pick<PreferencesPlugin, 'get' | 'set'>) {}

  async theme(): Promise<Theme> {
    const { value } = await this.preferences.get({ key: THEME_KEY });
    return THEMES.find((theme) => theme === value) ?? 'system';
  }

  async setTheme(theme: Theme): Promise<void> {
    await this.preferences.set({ key: THEME_KEY, value: theme });
  }

  async swipeBetweenCards(): Promise<boolean> {
    const { value } = await this.preferences.get({ key: SWIPE_KEY });
    return value !== 'false';
  }

  async setSwipeBetweenCards(enabled: boolean): Promise<void> {
    await this.preferences.set({ key: SWIPE_KEY, value: String(enabled) });
  }

  async cardPhotos(): Promise<CardPhotos> {
    const { value } = await this.preferences.get({ key: PHOTOS_KEY });
    return CARD_PHOTOS.find((display) => display === value) ?? 'inline';
  }

  async setCardPhotos(display: CardPhotos): Promise<void> {
    await this.preferences.set({ key: PHOTOS_KEY, value: display });
  }
}
