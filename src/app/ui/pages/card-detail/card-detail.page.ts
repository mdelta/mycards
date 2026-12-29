import { AsyncPipe } from '@angular/common';
import type { AfterViewInit, OnDestroy } from '@angular/core';
import { Component, ElementRef, computed, inject, input, signal } from '@angular/core';
import type { SafeUrl } from '@angular/platform-browser';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import type { Gesture, GestureDetail, ViewWillEnter, ViewWillLeave } from '@ionic/angular';
import {
  GestureController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonText,
  IonTitle,
  IonToolbar,
  ActionSheetController,
  AlertController,
  NavController,
  ToastController,
} from '@ionic/angular';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import {
  createOutline,
  documentOutline,
  globeOutline,
  imagesOutline,
  mapOutline,
  openOutline,
  qrCodeOutline,
  shareSocialOutline,
  star,
  starOutline,
} from 'ionicons/icons';

import type { Card } from '../../../domain/model/card';
import type { CardPhotos } from '../../../domain/model/settings';
import { barcodeValueOf } from '../../../domain/services/barcode-value';
import { CardService } from '../../../domain/services/card-service';
import { CardShareService } from '../../../domain/services/card-share-service';
import { isWebUrl, openShopSearch } from '../../../domain/services/links';
import {
  BACKUP_FILES,
  BARCODE_RENDERER,
  EXTERNAL_LAUNCHER,
  PRESENTATION_MODE,
  SETTINGS_STORE,
  TELEMETRY,
} from '../../../infrastructure/providers';
import { LanguageService } from '../../language.service';
import { LocalBalancePipe, LocalDatePipe } from '../../local-format';
import { PhotoUrlPipe } from '../../photo-url.pipe';
import { PhotoViewer } from '../../photo-viewer/photo-viewer';
import { CardListFilter } from '../../state/card-list-filter';

type BarcodeView = { kind: 'loading' } | { kind: 'none' } | { kind: 'error' } | { kind: 'image'; url: SafeUrl };

/** Position of the card in the list as shown (F-15); `index` counts from 1. */
interface ListPosition {
  index: number;
  total: number;
  previous?: string;
  next?: string;
}

/** A swipe needs this horizontal distance (px) or speed (px/ms), and must be more horizontal than vertical. */
const SWIPE_DISTANCE = 60;
const SWIPE_VELOCITY = 0.3;

/**
 * Shows a card at the checkout (F-03, quality goal 1): large barcode, card ID, bright screen. Below
 * it: details, tags, websites, the shop search (F-06, F-07, ADR-0005) and photos (F-09), as set in
 * Settings (F-17, ADR-0024). Swiping left or right shows the next or previous card of the list as
 * shown (F-15, ADR-0021). The star makes the card a favorite (F-17).
 */
@Component({
  selector: 'app-card-detail',
  templateUrl: 'card-detail.page.html',
  styleUrl: 'card-detail.page.scss',
  imports: [
    AsyncPipe,
    LocalBalancePipe,
    LocalDatePipe,
    PhotoUrlPipe,
    IonBackButton,
    IonButton,
    IonButtons,
    IonChip,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonText,
    IonTitle,
    IonToolbar,
    RouterLink,
    TranslocoDirective,
  ],
})
export class CardDetailPage implements ViewWillEnter, ViewWillLeave, AfterViewInit, OnDestroy {
  readonly language = inject(LanguageService).active;
  private readonly cardService = inject(CardService);
  private readonly renderer = inject(BARCODE_RENDERER);
  private readonly presentation = inject(PRESENTATION_MODE);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly launcher = inject(EXTERNAL_LAUNCHER);
  private readonly toasts = inject(ToastController);
  private readonly transloco = inject(TranslocoService);
  private readonly telemetry = inject(TELEMETRY);
  private readonly filter = inject(CardListFilter);
  private readonly nav = inject(NavController);
  private readonly gestures = inject(GestureController);
  private readonly viewer = inject(PhotoViewer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly settings = inject(SETTINGS_STORE);
  private readonly share = inject(CardShareService);
  private readonly files = inject(BACKUP_FILES);
  private readonly actionSheets = inject(ActionSheetController);
  private readonly alerts = inject(AlertController);
  private gesture?: Gesture;

  /** Route parameter. */
  readonly id = input.required<string>();

  readonly card = signal<Card | undefined>(undefined);
  readonly loaded = signal(false);
  readonly barcode = signal<BarcodeView>({ kind: 'loading' });
  readonly tagNames = signal<string[]>([]);
  readonly position = signal<ListPosition | undefined>(undefined);
  /** Setting "Swipe between cards" (on by default). */
  readonly swipeEnabled = signal(false);
  /** Setting "Front and back photos" (F-17, ADR-0024). */
  readonly photoDisplay = signal<CardPhotos>('inline');
  /** Edit waits until the favorite change is stored, so the editor never loads the old value. */
  readonly favoritePending = signal(false);
  /** QR code of the shown card while the share dialog is open (F-22, ADR-0026). */
  readonly shareQr = signal<SafeUrl | undefined>(undefined);
  readonly photos = computed(() => this.card()?.photos.filter((photo) => photo.role !== 'icon') ?? []);

  constructor() {
    addIcons({
      createOutline,
      documentOutline,
      globeOutline,
      imagesOutline,
      mapOutline,
      openOutline,
      qrCodeOutline,
      shareSocialOutline,
      star,
      starOutline,
    });
  }

  async ionViewWillEnter(): Promise<void> {
    void this.presentation.enter();
    const card = await this.cardService.get(this.id());
    this.card.set(card);
    this.loaded.set(true);
    if (card) {
      this.cardService.markUsed(card.id).catch(() => undefined);
      void this.telemetry.count('showCard');
      this.barcode.set(await this.render(card));
      this.photoDisplay.set(await this.settings.cardPhotos());
      this.swipeEnabled.set(await this.settings.swipeBetweenCards());
      this.gesture?.enable(this.swipeEnabled());
      this.position.set(this.swipeEnabled() ? await this.positionOf(card.id) : undefined);
      const tags = await this.cardService.listTags();
      this.tagNames.set(tags.filter((tag) => card.tagIds.includes(tag.id)).map((tag) => tag.name));
    }
  }

  ngAfterViewInit(): void {
    this.gesture = this.gestures.create(
      {
        el: this.host.nativeElement,
        gestureName: 'card-swipe',
        direction: 'x',
        threshold: 15,
        onEnd: (detail) => void this.onSwipe(detail),
      },
      true,
    );
    this.gesture.enable(this.swipeEnabled());
  }

  ngOnDestroy(): void {
    this.gesture?.destroy();
  }

  /** Swiping left shows the next card, swiping right the previous one; it stops at both ends. */
  async onSwipe(detail: Pick<GestureDetail, 'deltaX' | 'deltaY' | 'velocityX'>): Promise<void> {
    const horizontal = Math.abs(detail.deltaX) > Math.abs(detail.deltaY);
    if (!horizontal || (Math.abs(detail.deltaX) < SWIPE_DISTANCE && Math.abs(detail.velocityX) < SWIPE_VELOCITY)) {
      return;
    }
    const forward = detail.deltaX < 0;
    const target = forward ? this.position()?.next : this.position()?.previous;
    if (target) {
      // Replaces this page, so Back still returns to the list.
      await this.nav.navigateForward(['/cards', target], {
        replaceUrl: true,
        animationDirection: forward ? 'forward' : 'back',
      });
    }
  }

  /** The card moves to the end of its new group (ADR-0021), so the position is updated. */
  async toggleFavorite(card: Card): Promise<void> {
    this.favoritePending.set(true);
    try {
      const updated = await this.cardService.setFavorite(card.id, !card.favorite);
      this.card.set(updated);
      if (this.swipeEnabled()) {
        this.position.set(await this.positionOf(updated.id));
      }
    } finally {
      this.favoritePending.set(false);
    }
  }

  /** Asks "Show QR code" or "Send as file" (F-22, ADR-0026). */
  async shareCard(card: Card): Promise<void> {
    const t = (key: string): string => this.transloco.translate(`cardDetail.shareChoice.${key}`);
    const sheet = await this.actionSheets.create({
      header: t('header'),
      buttons: [
        { text: t('qrCode'), icon: 'qr-code-outline', role: 'qrCode' },
        { text: t('file'), icon: 'document-outline', role: 'file' },
        { text: t('cancel'), role: 'cancel' },
      ],
    });
    await sheet.present();
    const { role } = await sheet.onDidDismiss();
    if (role === 'qrCode') {
      await this.showShareQr(card);
    } else if (role === 'file') {
      await this.sendFile(card);
    }
  }

  /** A card with too much data for a QR code offers the file instead. */
  private async showShareQr(card: Card): Promise<void> {
    let svg: string;
    try {
      svg = await this.renderer.toSvg('QR_CODE', await this.share.qrText(card));
    } catch {
      const t = (key: string): string => this.transloco.translate(`cardDetail.shareTooLong.${key}`);
      const alert = await this.alerts.create({
        header: t('header'),
        message: t('message'),
        buttons: [
          { text: t('cancel'), role: 'cancel' },
          { text: t('file'), role: 'file' },
        ],
      });
      await alert.present();
      if ((await alert.onDidDismiss()).role === 'file') {
        await this.sendFile(card);
      }
      return;
    }
    // Safe: generated locally by the renderer, like the card's barcode.
    this.shareQr.set(
      this.sanitizer.bypassSecurityTrustUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`),
    );
  }

  private async sendFile(card: Card): Promise<void> {
    try {
      await this.files.share(await this.share.createFile(card));
    } catch {
      const message = this.transloco.translate('cardDetail.shareFailed');
      await (await this.toasts.create({ message, duration: 4000 })).present();
    }
  }

  /** Opens the tapped photo full screen (F-26, ADR-0024). */
  openPhoto(index: number): Promise<void> {
    return this.viewer.open(this.photos(), index);
  }

  async openUrl(url: string): Promise<void> {
    await this.reportFailure(isWebUrl(url) && (await this.launcher.open(url)));
  }

  async findShop(card: Card): Promise<void> {
    await this.reportFailure(await openShopSearch(this.launcher, card));
  }

  private async reportFailure(opened: boolean): Promise<void> {
    if (!opened) {
      const message = this.transloco.translate('cardDetail.openFailed');
      await (await this.toasts.create({ message, duration: 4000 })).present();
    }
  }

  ionViewWillLeave(): void {
    void this.presentation.exit();
  }

  /** Uses the filtered list; falls back to all cards if this card no longer matches the filter. */
  private async positionOf(id: string): Promise<ListPosition | undefined> {
    let ids = (await this.cardService.list(this.filter.query(), this.filter.tagIds())).map((card) => card.id);
    if (!ids.includes(id)) {
      ids = (await this.cardService.list()).map((card) => card.id);
    }
    const index = ids.indexOf(id);
    if (index < 0) {
      return undefined;
    }
    return { index: index + 1, total: ids.length, previous: ids[index - 1], next: ids[index + 1] };
  }

  private async render(card: Card): Promise<BarcodeView> {
    if (!card.barcodeType) {
      return { kind: 'none' };
    }
    try {
      const svg = await this.renderer.toSvg(card.barcodeType, barcodeValueOf(card));
      // Safe: the SVG is generated locally by the renderer and contains only shapes, no text or scripts.
      const url = this.sanitizer.bypassSecurityTrustUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
      return { kind: 'image', url };
    } catch {
      return { kind: 'error' };
    }
  }
}
