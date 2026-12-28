/** Color theme of the app (R-4); `system` follows the Android setting. */
export type Theme = 'system' | 'light' | 'dark';

export const THEMES: readonly Theme[] = ['system', 'light', 'dark'];

/** Front and back photos on the card screen (F-17, ADR-0024): not shown, below the details, or behind a button. */
export type CardPhotos = 'hidden' | 'inline' | 'button';

export const CARD_PHOTOS: readonly CardPhotos[] = ['hidden', 'inline', 'button'];

/** Tag filter of the card list (F-20, ADR-0021): one tag at a time, or several tags that a card must all have. */
export type TagFilterMode = 'single' | 'all';

export const TAG_FILTER_MODES: readonly TagFilterMode[] = ['single', 'all'];

/** Language setting (F-24, ADR-0027): `system` uses the first phone language MyCards has. */
export type Language = 'system' | UiLanguage;

/** Languages of the UI; English is the fallback. */
export type UiLanguage = 'en' | 'de';

export const UI_LANGUAGES: readonly UiLanguage[] = ['en', 'de'];

export const LANGUAGES: readonly Language[] = ['system', ...UI_LANGUAGES];

/** The UI language for a setting and the phone's languages (BCP 47 tags, preferred first). */
export function resolveLanguage(choice: Language, systemLanguages: readonly string[]): UiLanguage {
  if (choice !== 'system') {
    return choice;
  }
  for (const tag of systemLanguages) {
    const language = UI_LANGUAGES.find((ui) => ui === tag.split('-')[0].toLowerCase());
    if (language) {
      return language;
    }
  }
  return 'en';
}
