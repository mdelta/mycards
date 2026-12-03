/** Color theme of the app (R-4); `system` follows the Android setting. */
export type Theme = 'system' | 'light' | 'dark';

export const THEMES: readonly Theme[] = ['system', 'light', 'dark'];

/** Front and back photos on the card screen (F-17, ADR-0024): not shown, below the details, or behind a button. */
export type CardPhotos = 'hidden' | 'inline' | 'button';

export const CARD_PHOTOS: readonly CardPhotos[] = ['hidden', 'inline', 'button'];
