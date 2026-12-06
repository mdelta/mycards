/** Color theme of the app (R-4); `system` follows the Android setting. */
export type Theme = 'system' | 'light' | 'dark';

export const THEMES: readonly Theme[] = ['system', 'light', 'dark'];

/** Front and back photos on the card screen (F-17, ADR-0024): not shown, below the details, or behind a button. */
export type CardPhotos = 'hidden' | 'inline' | 'button';

export const CARD_PHOTOS: readonly CardPhotos[] = ['hidden', 'inline', 'button'];

/** Tag filter of the card list (F-20, ADR-0021): one tag at a time, or several tags that a card must all have. */
export type TagFilterMode = 'single' | 'all';

export const TAG_FILTER_MODES: readonly TagFilterMode[] = ['single', 'all'];
