import type { Language } from '../model/settings';

/** The language setting (F-24, ADR-0027); on Android it is the app's per-app language. */
export interface AppLanguage {
  /** The setting and the phone's (or browser's) languages, preferred first. */
  get(): Promise<{ choice: Language; system: readonly string[] }>;
  set(choice: Language): Promise<void>;
}
