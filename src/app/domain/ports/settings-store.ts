import type { CardPhotos, TagFilterMode, Theme } from '../model/settings';

/** App settings, kept apart from card data and not part of exports (ADR-0019). */
export interface SettingsStore {
  theme(): Promise<Theme>;
  setTheme(theme: Theme): Promise<void>;
  /** Swiping between cards on the card screen (F-15, ADR-0021); on by default. */
  swipeBetweenCards(): Promise<boolean>;
  setSwipeBetweenCards(enabled: boolean): Promise<void>;
  /** Front and back photos on the card screen (F-17, ADR-0024); `inline` by default. */
  cardPhotos(): Promise<CardPhotos>;
  setCardPhotos(display: CardPhotos): Promise<void>;
  /** Tag filter of the card list (F-20, ADR-0021); `single` by default. */
  tagFilterMode(): Promise<TagFilterMode>;
  setTagFilterMode(mode: TagFilterMode): Promise<void>;
}
