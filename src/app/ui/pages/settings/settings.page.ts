import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonRouterLink,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

import type { CardPhotos, Theme } from '../../../domain/model/settings';
import { CARD_PHOTOS, THEMES } from '../../../domain/model/settings';
import type { TelemetryConsent } from '../../../domain/model/telemetry';
import { APP_INFO, EXTERNAL_LAUNCHER, LOCK_SCREEN, SETTINGS_STORE, TELEMETRY } from '../../../infrastructure/providers';
import { ThemeService } from '../../theme.service';

export const SOURCE_CODE_URL = 'https://github.com/mdelta/mycards';
export const MANUAL_URL = 'https://mdelta.github.io/mycards/manual';

/**
 * App settings in groups: appearance, card screen, lock screen, privacy, help, about
 * (R-4, R-7, ADR-0019).
 */
@Component({
  selector: 'app-settings',
  templateUrl: 'settings.page.html',
  imports: [
    RouterLink,
    IonRouterLink,
    IonBackButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonNote,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToggle,
    IonToolbar,
    TranslocoDirective,
  ],
})
export class SettingsPage {
  private readonly launcher = inject(EXTERNAL_LAUNCHER);
  private readonly toasts = inject(ToastController);
  private readonly transloco = inject(TranslocoService);
  private readonly alerts = inject(AlertController);
  readonly telemetry = inject(TELEMETRY);
  readonly lockScreen = inject(LOCK_SCREEN);
  readonly consent = signal<TelemetryConsent>({ crashReports: false, usageData: false });
  readonly themes = THEMES;
  readonly themeService = inject(ThemeService);
  readonly version = signal<string | undefined>(undefined);
  private readonly settings = inject(SETTINGS_STORE);
  readonly swipeBetweenCards = signal(true);
  readonly cardPhotoOptions = CARD_PHOTOS;
  readonly cardPhotos = signal<CardPhotos>('inline');

  constructor() {
    void this.settings.swipeBetweenCards().then((enabled) => this.swipeBetweenCards.set(enabled));
    void this.settings.cardPhotos().then((display) => this.cardPhotos.set(display));
    void inject(APP_INFO)
      .version()
      .then((version) => this.version.set(version));
    if (this.telemetry.available) {
      void this.telemetry.consent().then((consent) => this.consent.set(consent));
    }
  }

  onTheme(event: CustomEvent<{ value: Theme }>): void {
    void this.themeService.set(event.detail.value);
  }

  async onSwipeBetweenCards(event: CustomEvent<{ checked: boolean }>): Promise<void> {
    this.swipeBetweenCards.set(event.detail.checked);
    await this.settings.setSwipeBetweenCards(event.detail.checked);
  }

  async onCardPhotos(event: CustomEvent<{ value: CardPhotos }>): Promise<void> {
    this.cardPhotos.set(event.detail.value);
    await this.settings.setCardPhotos(event.detail.value);
  }

  /** Turning a switch on first shows which data is sent (ADR-0018). */
  async onConsent(key: keyof TelemetryConsent, event: CustomEvent<{ checked: boolean }>): Promise<void> {
    const checked = event.detail.checked;
    if (checked && !(await this.confirmConsent(key))) {
      (event.target as HTMLIonToggleElement).checked = false;
      return;
    }
    const consent = { ...this.consent(), [key]: checked };
    this.consent.set(consent);
    await this.telemetry.setConsent(consent);
  }

  private async confirmConsent(key: keyof TelemetryConsent): Promise<boolean> {
    const t = (k: string): string => this.transloco.translate(`settings.reports.${k}`);
    const alert = await this.alerts.create({
      header: t(`${key}Consent.header`),
      message: t(`${key}Consent.message`),
      cssClass: 'consent-alert',
      buttons: [
        { text: t('cancel'), role: 'cancel' },
        { text: t('turnOn'), role: 'confirm' },
      ],
    });
    await alert.present();
    return (await alert.onDidDismiss()).role === 'confirm';
  }

  /** Android's own prompt for adding the lock-screen tile (ADR-0006). */
  async addTile(): Promise<void> {
    const result = await this.lockScreen.requestAddTile();
    const message = this.transloco.translate(`settings.lockScreen.${result}`);
    await (await this.toasts.create({ message, duration: 3000 })).present();
  }

  openSourceCode(): Promise<void> {
    return this.open(SOURCE_CODE_URL);
  }

  /** The manual lives on GitHub Pages only, so it can change without a release (ADR-0019). */
  openManual(): Promise<void> {
    return this.open(MANUAL_URL);
  }

  private async open(url: string): Promise<void> {
    if (!(await this.launcher.open(url))) {
      const message = this.transloco.translate('cardDetail.openFailed');
      await (await this.toasts.create({ message, duration: 4000 })).present();
    }
  }
}
