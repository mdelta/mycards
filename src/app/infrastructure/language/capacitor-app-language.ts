import type { Language } from '../../domain/model/settings';
import { UI_LANGUAGES } from '../../domain/model/settings';
import type { AppLanguage } from '../../domain/ports/app-language';

/** The app's own native plugin (`AppLanguagePlugin.kt`); language lists are comma-separated BCP 47 tags. */
export interface AppLanguagePlugin {
  get(): Promise<{ app: string; system: string }>;
  set(options: { app: string }): Promise<void>;
}

/** Android's per-app language: also used by the lock-screen tile and Android's app settings. */
export class CapacitorAppLanguage implements AppLanguage {
  constructor(private readonly plugin: AppLanguagePlugin) {}

  async get(): Promise<{ choice: Language; system: readonly string[] }> {
    const { app, system } = await this.plugin.get();
    const first = tags(app)[0]?.split('-')[0].toLowerCase();
    return { choice: UI_LANGUAGES.find((language) => language === first) ?? 'system', system: tags(system) };
  }

  async set(choice: Language): Promise<void> {
    await this.plugin.set({ app: choice === 'system' ? '' : choice });
  }
}

function tags(list: string): string[] {
  return list.split(',').filter((tag) => tag !== '');
}
