import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ActionSheetController,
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
import { addIcons } from 'ionicons';
import { logoGithub, mailOutline } from 'ionicons/icons';

import type { CardPhotos, Language, TagFilterMode, Theme } from '../../../domain/model/settings';
import { CARD_PHOTOS, LANGUAGES, TAG_FILTER_MODES, THEMES } from '../../../domain/model/settings';
import type { TelemetryConsent } from '../../../domain/model/telemetry';
import { APP_INFO, EXTERNAL_LAUNCHER, LOCK_SCREEN, SETTINGS_STORE, TELEMETRY } from '../../../infrastructure/providers';
import { LanguageService } from '../../language.service';
import { CardListFilter } from '../../state/card-list-filter';
import { ThemeService } from '../../theme.service';
import { TourService } from '../../tour/tour.service';

export const SOURCE_CODE_URL = 'https://github.com/mdelta/mycards';
export const MANUAL_URL = 'https://mdelta.github.io/mycards/manual';
export const ISSUES_URL = 'https://github.com/mdelta/mycards/issues';
/** Android opens Play links in the Play Store app. */
export const PLAY_URL = 'https://play.google.com/store/apps/details?id=de.orisian.apps.mycards';
export const CONTACT_EMAIL = 'app-mycards@orisian.de';

/**
 * App settings in groups: appearance, card list, card screen, lock screen, privacy, help, about
 * (R-4, R-7, R-8, ADR-0019).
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
  private readonly actionSheets = inject(ActionSheetController);
  private readonly appInfo = inject(APP_INFO);
  readonly telemetry = inject(TELEMETRY);
  readonly lockScreen = inject(LOCK_SCREEN);
  readonly consent = signal<TelemetryConsent>({ crashReports: false, usageData: false });
  readonly themes = THEMES;
  readonly themeService = inject(ThemeService);
  readonly languages = LANGUAGES;
  readonly languageService = inject(LanguageService);
  readonly version = signal<string | undefined>(undefined);
  private readonly settings = inject(SETTINGS_STORE);
  readonly swipeBetweenCards = signal(true);
  readonly cardPhotoOptions = CARD_PHOTOS;
  readonly cardPhotos = signal<CardPhotos>('inline');
  private readonly filter = inject(CardListFilter);
  private readonly tour = inject(TourService);
  readonly tagFilterModes = TAG_FILTER_MODES;
  readonly tagFilterMode = signal<TagFilterMode>('single');

  constructor() {
    void this.settings.swipeBetweenCards().then((enabled) => this.swipeBetweenCards.set(enabled));
    void this.settings.cardPhotos().then((display) => this.cardPhotos.set(display));
    void this.settings.tagFilterMode().then((mode) => this.tagFilterMode.set(mode));
    addIcons({ logoGithub, mailOutline });
    void this.appInfo.version().then((version) => this.version.set(version));
    if (this.telemetry.available) {
      void this.telemetry.consent().then((consent) => this.consent.set(consent));
    }
  }

  onLanguage(event: CustomEvent<{ value: Language }>): void {
    void this.languageService.set(event.detail.value);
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

  /** Changing the mode clears the tags selected in the card list, so all cards show (F-20). */
  async onTagFilterMode(event: CustomEvent<{ value: TagFilterMode }>): Promise<void> {
    if (event.detail.value === this.tagFilterMode()) {
      return;
    }
    this.tagFilterMode.set(event.detail.value);
    this.filter.tagIds.set([]);
    await this.settings.setTagFilterMode(event.detail.value);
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

  /** Opens MyCards in the Play Store to rate it; no in-app prompt (F-23, ADR-0019). */
  /** Starts the tour for new users again (F-25, ADR-0028). */
  showTour(): Promise<void> {
    return this.tour.start();
  }

  rate(): Promise<void> {
    return this.open(PLAY_URL);
  }

  /** Bug reports, feedback, ideas and help: by email or as a GitHub issue (R-8, ADR-0019). */
  async contact(): Promise<void> {
    const t = (key: string): string => this.transloco.translate(`settings.help.${key}`);
    const sheet = await this.actionSheets.create({
      header: t('contactHeader'),
      buttons: [
        { text: t('contactEmail'), icon: 'mail-outline', role: 'email' },
        { text: t('contactGitHub'), icon: 'logo-github', role: 'github' },
        { text: t('contactCancel'), role: 'cancel' },
      ],
    });
    await sheet.present();
    const { role } = await sheet.onDidDismiss();
    if (role === 'email') {
      await this.open(await this.contactMailUrl());
    } else if (role === 'github') {
      await this.open(ISSUES_URL);
    }
  }

  /** The versions are visible in the new email, so the user can delete them; line breaks are CRLF (RFC 6068). */
  private async contactMailUrl(): Promise<string> {
    const subject = this.transloco.translate('settings.help.contactSubject');
    const body = this.transloco.translate('settings.help.contactBody', {
      appVersion: this.version() ?? this.transloco.translate('settings.about.versionBrowser'),
      androidVersion: (await this.appInfo.androidVersion()) ?? '–',
    });
    return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\r?\n/g, '\r\n'))}`;
  }

  private async open(url: string): Promise<void> {
    if (!(await this.launcher.open(url))) {
      const message = this.transloco.translate('cardDetail.openFailed');
      await (await this.toasts.create({ message, duration: 4000 })).present();
    }
  }
}
