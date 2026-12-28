import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import type { Language, UiLanguage } from '../domain/model/settings';
import { resolveLanguage } from '../domain/model/settings';
import { APP_LANGUAGE } from '../infrastructure/providers';

/** Applies the language setting to Transloco and the page (F-24, ADR-0027). */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly appLanguage = inject(APP_LANGUAGE);
  private readonly transloco = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);
  private system: readonly string[] = [];

  readonly choice = signal<Language>('system');
  /** The language texts, dates and numbers are shown in. */
  readonly active = signal<UiLanguage>('en');

  /** Reads the setting again, e.g. after it was changed in Android's app settings. */
  async init(): Promise<void> {
    try {
      const { choice, system } = await this.appLanguage.get();
      this.choice.set(choice);
      this.system = system;
    } catch {
      // Keeps the current language.
    }
    await this.apply();
  }

  async set(choice: Language): Promise<void> {
    this.choice.set(choice);
    await this.appLanguage.set(choice);
    await this.apply();
  }

  private async apply(): Promise<void> {
    const language = resolveLanguage(this.choice(), this.system);
    await firstValueFrom(this.transloco.load(language));
    this.transloco.setActiveLang(language);
    this.active.set(language);
    this.document.documentElement.lang = language;
  }
}
