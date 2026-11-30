import type { Theme } from '../model/settings';

/** App settings, kept apart from card data and not part of exports (ADR-0019). */
export interface SettingsStore {
  theme(): Promise<Theme>;
  setTheme(theme: Theme): Promise<void>;
  /** Swiping between cards on the card screen (F-15, ADR-0021); on by default. */
  swipeBetweenCards(): Promise<boolean>;
  setSwipeBetweenCards(enabled: boolean): Promise<void>;
}
