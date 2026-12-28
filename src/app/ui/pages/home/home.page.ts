import { AsyncPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import type { ReorderEndCustomEvent, ViewWillEnter } from '@ionic/angular';
import {
  IonButton,
  IonButtons,
  IonChip,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonReorder,
  IonReorderGroup,
  IonRouterLink,
  IonSearchbar,
  IonTitle,
  IonToolbar,
  ActionSheetController,
  ToastController,
} from '@ionic/angular';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import {
  add,
  createOutline,
  reorderThreeOutline,
  scanOutline,
  settingsOutline,
  star,
  swapVerticalOutline,
} from 'ionicons/icons';

import { BackupError } from '../../../domain/model/backup-error';
import type { Card, Tag } from '../../../domain/model/card';
import { photoOf } from '../../../domain/model/photo';
import type { TagFilterMode } from '../../../domain/model/settings';
import { ScannerNotReadyError } from '../../../domain/ports/barcode-scanner';
import { filterCards } from '../../../domain/services/card-filter';
import { CardService } from '../../../domain/services/card-service';
import { CardShareService } from '../../../domain/services/card-share-service';
import { BARCODE_SCANNER, SETTINGS_STORE, TELEMETRY } from '../../../infrastructure/providers';
import { CardAvatarComponent } from '../../components/card-avatar/card-avatar.component';
import { PhotoUrlPipe } from '../../photo-url.pipe';
import { ReceiveSharedCard } from '../../receive-shared-card';
import { CardListFilter } from '../../state/card-list-filter';
import { TourService } from '../../tour/tour.service';

/**
 * Card list: favorites first in manual order, search, tag filter (F-04, F-07, F-12, F-14); entry
 * point for adding cards by scan or by hand (F-02, F-10, F-18). In sort mode, cards are dragged within their group (ADR-0021).
 */
@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    AsyncPipe,
    PhotoUrlPipe,
    IonButton,
    IonButtons,
    CardAvatarComponent,
    IonChip,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonNote,
    IonReorder,
    IonReorderGroup,
    IonRouterLink,
    IonSearchbar,
    IonTitle,
    IonToolbar,
    RouterLink,
    TranslocoDirective,
  ],
})
export class HomePage implements ViewWillEnter {
  private readonly cardService = inject(CardService);
  readonly iconPhotoOf = (card: Card): string | undefined => photoOf(card.photos, 'icon')?.id;
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastController);
  private readonly actionSheets = inject(ActionSheetController);
  private readonly transloco = inject(TranslocoService);
  readonly scanner = inject(BARCODE_SCANNER);
  private readonly share = inject(CardShareService);
  private readonly receiveCard = inject(ReceiveSharedCard);
  private readonly telemetry = inject(TELEMETRY);
  private readonly filter = inject(CardListFilter);
  private readonly settings = inject(SETTINGS_STORE);
  private readonly tour = inject(TourService);

  readonly cards = signal<Card[]>([]);
  readonly loaded = signal(false);
  readonly tags = signal<Tag[]>([]);
  readonly query = this.filter.query;
  readonly selectedTags = this.filter.tagIds;
  readonly tagFilterMode = signal<TagFilterMode>('single');
  readonly visibleCards = computed(() => filterCards(this.cards(), this.query(), this.selectedTags()));
  readonly sorting = signal(false);
  readonly favorites = computed(() => this.cards().filter((card) => card.favorite));
  readonly otherCards = computed(() => this.cards().filter((card) => !card.favorite));

  constructor() {
    addIcons({ add, createOutline, reorderThreeOutline, scanOutline, settingsOutline, star, swapVerticalOutline });
    this.tour.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event === 'cards') {
        void this.load();
      } else if (event === 'scan') {
        void this.addFirstCard();
      } else {
        void this.router.navigate(['/backup']);
      }
    });
  }

  async ionViewWillEnter(): Promise<void> {
    await this.tour.deleteLeftover();
    await this.load();
    if (!this.cards().length) {
      void this.tour.startIfNew();
    }
  }

  private async load(): Promise<void> {
    const [cards, tags, mode] = await Promise.all([
      this.cardService.list(),
      this.cardService.listTags(),
      this.settings.tagFilterMode(),
    ]);
    this.cards.set(cards);
    this.tags.set(tags);
    this.tagFilterMode.set(mode);
    const known = new Set(tags.map((tag) => tag.id));
    if (this.selectedTags().some((id) => !known.has(id))) {
      this.selectedTags.update((ids) => ids.filter((id) => known.has(id)));
    }
    this.loaded.set(true);
  }

  /** Sorting always applies to the whole list, so search and tag filter are cleared first. */
  startSorting(): void {
    this.filter.clear();
    this.sorting.set(true);
  }

  stopSorting(): void {
    this.sorting.set(false);
  }

  /** Moves a card within its group and stores the new order of that group right away. */
  async reorder(group: readonly Card[], event: ReorderEndCustomEvent): Promise<void> {
    const ordered: Card[] = event.detail.complete([...group]);
    if (ordered.every((card, index) => card === group[index])) {
      return;
    }
    const others = this.cards().filter((card) => !group.includes(card));
    this.cards.set(ordered[0]?.favorite ? [...ordered, ...others] : [...others, ...ordered]);
    try {
      await this.cardService.reorder(ordered.map((card) => card.id));
    } catch {
      this.cards.set(await this.cardService.list());
      const message = this.transloco.translate('cardList.sortFailed');
      await (await this.toasts.create({ message, duration: 4000 })).present();
    }
  }

  isTagSelected(id: string): boolean {
    return this.selectedTags().includes(id);
  }

  /** `single`: the tapped tag replaces the selection; `all`: each tap adds or removes a tag (F-20). */
  toggleTag(id: string): void {
    this.selectedTags.update((ids) => {
      if (ids.includes(id)) {
        return ids.filter((other) => other !== id);
      }
      return this.tagFilterMode() === 'all' ? [...ids, id] : [id];
    });
  }

  onSearch(event: CustomEvent<{ value?: string | null }>): void {
    this.query.set(event.detail.value ?? '');
  }

  /** "+" asks whether to scan or to type the card in; without a scanner it opens the editor directly (F-18). */
  async add(): Promise<void> {
    if (!this.scanner.available) {
      await this.router.navigate(['/cards/new']);
      return;
    }
    const t = (key: string): string => this.transloco.translate(`cardList.addChoice.${key}`);
    const sheet = await this.actionSheets.create({
      header: t('header'),
      buttons: [
        { text: t('scan'), icon: 'scan-outline', role: 'scan' },
        { text: t('manual'), icon: 'create-outline', role: 'manual' },
        { text: t('cancel'), role: 'cancel' },
      ],
    });
    await sheet.present();
    const { role } = await sheet.onDidDismiss();
    if (role === 'scan') {
      await this.scan();
    } else if (role === 'manual') {
      await this.router.navigate(['/cards/new']);
    }
  }

  /** "Scan first card" on the tour's last tip (ADR-0028): the scanner, or the editor without one. */
  async addFirstCard(): Promise<void> {
    if (this.scanner.available) {
      await this.scan();
    } else {
      await this.router.navigate(['/cards/new']);
    }
  }

  /** A QR code with a shared card (F-22, ADR-0026) is received instead of opening the editor. */
  private async receiveShared(text: string): Promise<boolean> {
    let content;
    try {
      content = this.share.readText(text);
    } catch (error) {
      const key = error instanceof BackupError && error.reason === 'newerVersion' ? 'receiveNewer' : 'receiveFailed';
      const toast = await this.toasts.create({ message: this.transloco.translate(`cardList.${key}`), duration: 4000 });
      await toast.present();
      return true;
    }
    if (!content) {
      return false;
    }
    await this.receiveCard.receive(content);
    return true;
  }

  /** Scans a barcode and opens the editor pre-filled with its type and value; a shared card is received. */
  async scan(): Promise<void> {
    try {
      const barcode = await this.scanner.scan();
      if (barcode?.type === 'QR_CODE' && (await this.receiveShared(barcode.value))) {
        return;
      }
      if (barcode) {
        void this.telemetry.count('scan');
        await this.router.navigate(['/cards/new'], {
          queryParams: { scannedType: barcode.type, scannedValue: barcode.value },
        });
      }
    } catch (error) {
      const key = error instanceof ScannerNotReadyError ? 'scannerNotReady' : 'scanFailed';
      const toast = await this.toasts.create({ message: this.transloco.translate(`cardList.${key}`), duration: 4000 });
      await toast.present();
    }
  }
}
