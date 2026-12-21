import { AsyncPipe } from '@angular/common';
import type { OnInit } from '@angular/core';
import { Component, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import {
  ActionSheetController,
  AlertController,
  IonAccordion,
  IonAccordionGroup,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTextarea,
  IonThumbnail,
  IonTitle,
  IonToggle,
  IonToolbar,
  NavController,
  ModalController,
  ToastController,
} from '@ionic/angular';
import type { ViewDidEnter } from '@ionic/angular';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { add, cameraOutline, closeCircleOutline, colorWandOutline, imageOutline, trash } from 'ionicons/icons';
import { map } from 'rxjs';

import type { BarcodeType } from '../../../domain/model/barcode-type';
import { BARCODE_TYPE_NAMES, isRecommendedBarcodeType } from '../../../domain/model/barcode-type';
import type { Card, Photo, PhotoRole, Tag, WebsiteLink } from '../../../domain/model/card';
import { CARD_COLORS, cardInitialOf, isCardColor } from '../../../domain/model/card-appearance';
import { photoOf, withPhoto } from '../../../domain/model/photo';
import type { PhotoSourceKind } from '../../../domain/ports/photo-source';
import type { CardDraft, CardValidationError } from '../../../domain/services/card-draft';
import { CardService, InvalidCardError } from '../../../domain/services/card-service';
import { PhotoService } from '../../../domain/services/photo-service';
import { TELEMETRY } from '../../../infrastructure/providers';
import { CARD_ICONS, CARD_ICON_KEYS } from '../../card-icons';
import type { BarcodeTypeChoice } from '../../components/barcode-type-picker/barcode-type-picker.component';
import { BarcodeTypePickerComponent } from '../../components/barcode-type-picker/barcode-type-picker.component';
import { CardAvatarComponent } from '../../components/card-avatar/card-avatar.component';
import type { TagPickerResult } from '../../components/tag-picker/tag-picker.component';
import { TagPickerComponent } from '../../components/tag-picker/tag-picker.component';
import { PhotoUrlPipe } from '../../photo-url.pipe';

/**
 * Manual card creation and editing (F-01, F-10), including color, icon, tags and links (F-06, F-07,
 * ADR-0016) and photos (F-09). Validation rules live in `CardService`.
 */
@Component({
  selector: 'app-card-editor',
  templateUrl: 'card-editor.page.html',
  styleUrl: 'card-editor.page.scss',
  imports: [
    AsyncPipe,
    CardAvatarComponent,
    PhotoUrlPipe,
    IonAccordion,
    IonAccordionGroup,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonSelect,
    IonSelectOption,
    IonText,
    IonTextarea,
    IonThumbnail,
    IonTitle,
    IonToggle,
    IonToolbar,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
})
export class CardEditorPage implements OnInit, ViewDidEnter {
  private readonly cardService = inject(CardService);
  private readonly nav = inject(NavController);
  private readonly alerts = inject(AlertController);
  private readonly actionSheets = inject(ActionSheetController);
  private readonly toasts = inject(ToastController);
  private readonly modals = inject(ModalController);
  private pendingTags: Promise<void> = Promise.resolve();
  private readonly photoService = inject(PhotoService);
  private readonly transloco = inject(TranslocoService);
  private readonly telemetry = inject(TELEMETRY);

  /** Route parameter; undefined when creating a new card. */
  readonly id = input<string>();
  /** Query parameters set after a camera scan (F-02); pre-fill a new card. */
  readonly scannedType = input<string>();
  readonly scannedValue = input<string>();
  private readonly storeNameInput = viewChild<IonInput>('storeName');

  readonly colors = CARD_COLORS;
  readonly icons = CARD_ICONS;
  readonly iconKeys = CARD_ICON_KEYS;
  readonly initialOf = cardInitialOf;
  readonly notFound = signal(false);
  readonly tags = signal<Tag[]>([]);
  /** Edited outside the reactive form: rows are added and removed freely. */
  readonly websites = signal<Required<WebsiteLink>[]>([]);
  readonly websiteError = signal(false);
  /** The model allows more photos (`other`); the editor offers front and back for now. */
  readonly photoRoles = ['front', 'back'] as const;
  readonly photos = signal<Photo[]>([]);
  readonly form = inject(NonNullableFormBuilder).group({
    storeName: '',
    cardId: '',
    barcodeType: '' as BarcodeType | '',
    barcodeValue: '',
    note: '',
    validFrom: '',
    expiry: '',
    balance: '' as string | number | null,
    balanceType: '',
    favorite: false,
    showOnLockScreen: false,
    color: '',
    icon: '',
    tagIds: new FormControl<string[]>([], { nonNullable: true }),
    homepageUrl: '',
    shopSearchTerm: '',
  });
  /** Form values the template previews live (avatar, palette and icon selection). */
  readonly appearance = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });

  constructor() {
    addIcons({ add, cameraOutline, closeCircleOutline, colorWandOutline, imageOutline, trash });
    // A barcode value error refers to the previous type, so it no longer applies after a type change.
    this.form.controls.barcodeType.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      for (const control of [this.form.controls.cardId, this.form.controls.barcodeValue]) {
        if (control.hasError('barcodeValueInvalid')) {
          const { barcodeValueInvalid: _, ...others } = control.errors ?? {};
          control.setErrors(Object.keys(others).length ? others : null);
        }
      }
    });
  }

  async ngOnInit(): Promise<void> {
    await this.loadCard();
    this.tags.set(await this.cardService.listTags());
  }

  /** A new card starts in the store name, so the user can type right away (F-18). */
  async ionViewDidEnter(): Promise<void> {
    if (!this.id()) {
      await this.storeNameInput()?.setFocus();
    }
  }

  private async loadCard(): Promise<void> {
    const id = this.id();
    if (!id) {
      this.prefillScan();
      return;
    }
    const card = await this.cardService.get(id);
    if (card) {
      this.form.setValue(toFormValue(card));
      this.websites.set(card.websites.map((site) => ({ label: site.label ?? '', url: site.url })));
      this.photos.set(card.photos);
    } else {
      this.notFound.set(true);
    }
  }

  private prefillScan(): void {
    const type = this.scannedType();
    const value = this.scannedValue();
    if (type && isRecommendedBarcodeType(type) && value) {
      this.form.patchValue({ barcodeType: type, cardId: value });
    }
  }

  hasError(error: CardValidationError): boolean {
    return Object.values(this.form.controls).some((control) => control.hasError(error));
  }

  selectColor(color: string): void {
    this.form.controls.color.setValue(color);
  }

  /** A built-in icon or the first letter (`''`) replaces a custom icon image. */
  selectIcon(icon: string): void {
    this.form.controls.icon.setValue(icon);
    this.photos.update((photos) => withPhoto(photos, 'icon', undefined));
  }

  photoIdOf(role: PhotoRole): string | undefined {
    return photoOf(this.photos(), role)?.id;
  }

  /** Takes, picks or removes the front or back photo, or the custom icon image. */
  async editPhoto(role: Exclude<PhotoRole, 'other'>): Promise<void> {
    const sheet = await this.actionSheets.create({
      header: this.translate(`photos.${role}`),
      buttons: [
        { text: this.translate('photos.take'), icon: 'camera-outline', data: 'camera' },
        { text: this.translate('photos.choose'), icon: 'image-outline', data: 'gallery' },
        ...(this.photoIdOf(role)
          ? [{ text: this.translate('photos.remove'), icon: 'trash', role: 'destructive', data: 'remove' }]
          : []),
        { text: this.translate('cancel'), role: 'cancel' },
      ],
    });
    await sheet.present();
    const { data } = await sheet.onDidDismiss<PhotoSourceKind | 'remove'>();
    if (data === 'remove') {
      this.photos.update((photos) => withPhoto(photos, role, undefined));
    } else if (data === 'camera' || data === 'gallery') {
      await this.capture(role, data);
    }
  }

  private async capture(role: Exclude<PhotoRole, 'other'>, source: PhotoSourceKind): Promise<void> {
    let id: string | undefined;
    try {
      id = await this.photoService.capture(source, role === 'icon' ? 'icon' : 'photo');
    } catch {
      const toast = await this.toasts.create({ message: this.translate('photos.failed'), duration: 3000 });
      await toast.present();
      return;
    }
    if (id) {
      this.photos.update((photos) => withPhoto(photos, role, id));
      if (role === 'icon') {
        this.form.controls.icon.setValue('');
      }
    }
  }

  addWebsite(): void {
    this.websites.update((sites) => [...sites, { label: '', url: '' }]);
  }

  removeWebsite(index: number): void {
    this.websites.update((sites) => sites.filter((_, i) => i !== index));
    this.websiteError.set(false);
  }

  editWebsite(index: number, field: keyof WebsiteLink, event: CustomEvent<{ value?: string | null }>): void {
    const value = event.detail.value ?? '';
    this.websites.update((sites) => sites.map((site, i) => (i === index ? { ...site, [field]: value } : site)));
    this.websiteError.set(false);
  }

  /** Shown name of a barcode type, e.g. "Code 128" for `CODE_128` (F-21). */
  barcodeTypeName(type: BarcodeTypeChoice): string {
    return type ? BARCODE_TYPE_NAMES[type] : this.transloco.translate('cardEditor.fields.barcodeTypeNone');
  }

  /** Opens the barcode type picker (F-21, ADR-0017) and sets the chosen type. */
  async pickBarcodeType(): Promise<void> {
    const modal = await this.modals.create({
      component: BarcodeTypePickerComponent,
      componentProps: { selected: this.form.controls.barcodeType.value },
    });
    await modal.present();
    const { role, data } = await modal.onDidDismiss<BarcodeTypeChoice>();
    if (role === 'confirm' && data !== undefined) {
      this.form.controls.barcodeType.setValue(data);
      this.form.controls.barcodeType.markAsDirty();
    }
  }

  /** Opens the tag picker; creates the new tags it returns and assigns the chosen ones (F-19). */
  async addTags(): Promise<void> {
    const picking = this.pickTags();
    // A failed tag creation is reported by addTags() and must not block later saves.
    this.pendingTags = picking.catch(() => undefined);
    await picking;
  }

  private async pickTags(): Promise<void> {
    const modal = await this.modals.create({
      component: TagPickerComponent,
      componentProps: { tags: this.tags(), selected: this.form.controls.tagIds.value },
    });
    await modal.present();
    const { role, data } = await modal.onDidDismiss<TagPickerResult>();
    if (role !== 'confirm' || !data) {
      return;
    }
    const created = await Promise.all(data.newNames.map((name) => this.cardService.ensureTag(name)));
    const known = new Set(this.tags().map((tag) => tag.id));
    const added = created.filter((tag) => !known.has(tag.id));
    if (added.length) {
      this.tags.update((tags) => [...tags, ...added].sort((a, b) => a.name.localeCompare(b.name)));
    }
    this.form.controls.tagIds.setValue([...new Set([...data.tagIds, ...created.map((tag) => tag.id)])]);
  }

  async save(): Promise<void> {
    // Saving right after "Done" must include the tags the picker is still creating.
    await this.pendingTags;
    const draft = { ...toDraft(this.form.getRawValue(), this.websites()), photos: this.photos() };
    const id = this.id();
    try {
      await (id ? this.cardService.update(id, draft) : this.cardService.create(draft));
    } catch (error) {
      if (error instanceof InvalidCardError) {
        this.showErrors(error.errors);
        return;
      }
      throw error;
    }
    if (!id && !this.scannedValue()) {
      void this.telemetry.count('addManually');
    }
    this.pruneUnusedPhotos();
    await (id ? this.nav.navigateBack(['/cards', id]) : this.nav.navigateBack('/home'));
  }

  /**
   * Puts domain errors on their form controls, so Ionic shows them: it derives `ion-invalid` from the
   * control status and would overwrite a manually set class. Editing a field clears its error.
   */
  private showErrors(errors: CardValidationError[]): void {
    for (const control of Object.values(this.form.controls)) {
      control.setErrors(null);
    }
    this.websiteError.set(errors.includes('websiteUrlInvalid'));
    for (const error of errors.filter((e) => e !== 'websiteUrlInvalid')) {
      const control = this.form.controls[this.fieldFor(error)];
      control.setErrors({ ...control.errors, [error]: true });
      control.markAsTouched();
    }
  }

  private fieldFor(error: Exclude<CardValidationError, 'websiteUrlInvalid'>): keyof FormValue {
    if (error === 'barcodeValueInvalid') {
      return this.form.controls.barcodeValue.value.trim() ? 'barcodeValue' : 'cardId';
    }
    return ERROR_FIELDS[error];
  }

  async confirmDelete(): Promise<void> {
    const id = this.id();
    if (!id) {
      return;
    }
    const t = (key: string, params?: Record<string, string>): string => this.translate(key, params);
    const alert = await this.alerts.create({
      header: t('deleteConfirm.header'),
      message: t('deleteConfirm.message', { storeName: this.form.controls.storeName.value }),
      buttons: [
        { text: t('cancel'), role: 'cancel' },
        { text: t('delete'), role: 'destructive' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role === 'destructive') {
      await this.cardService.delete(id);
      this.pruneUnusedPhotos();
      await this.nav.navigateBack('/home');
    }
  }

  /** Replaced and removed photos, and photos of discarded edits, are deleted after a write. */
  private pruneUnusedPhotos(): void {
    this.photoService.pruneUnused().catch(() => undefined);
  }

  private translate(key: string, params?: Record<string, string>): string {
    return this.transloco.translate(`cardEditor.${key}`, params);
  }
}

type FormValue = CardEditorPage['form']['value'] & {};

const ERROR_FIELDS: Record<
  Exclude<CardValidationError, 'barcodeValueInvalid' | 'websiteUrlInvalid'>,
  keyof FormValue
> = {
  storeNameRequired: 'storeName',
  cardIdRequired: 'cardId',
  balanceInvalid: 'balance',
  expiryBeforeValidFrom: 'expiry',
  colorInvalid: 'color',
  homepageUrlInvalid: 'homepageUrl',
};

function toFormValue(card: Card): Required<FormValue> {
  return {
    storeName: card.storeName,
    cardId: card.cardId,
    barcodeType: card.barcodeType ?? '',
    barcodeValue: card.barcodeValue ?? '',
    note: card.note ?? '',
    validFrom: card.validFrom ?? '',
    expiry: card.expiry ?? '',
    balance: card.balance ?? '',
    balanceType: card.balanceType ?? '',
    favorite: card.favorite,
    showOnLockScreen: card.showOnLockScreen,
    color: card.color && isCardColor(card.color) ? card.color : '',
    icon: card.icon ?? '',
    tagIds: card.tagIds,
    homepageUrl: card.homepageUrl ?? '',
    shopSearchTerm: card.shopSearchTerm ?? '',
  };
}

function toDraft(value: Required<FormValue>, websites: WebsiteLink[]): CardDraft {
  const { barcodeType, balance, ...rest } = value;
  return {
    ...rest,
    websites,
    barcodeType: barcodeType || undefined,
    balance: balance === '' || balance === null ? undefined : Number(balance),
  };
}
