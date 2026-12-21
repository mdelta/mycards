import { Component, Input, computed, inject, signal, viewChild } from '@angular/core';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonItemDivider,
  IonLabel,
  IonList,
  IonNote,
  IonText,
  IonTitle,
  IonToolbar,
  ModalController,
} from '@ionic/angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { checkmark } from 'ionicons/icons';

import type { BarcodeType } from '../../../domain/model/barcode-type';
import {
  BARCODE_TYPE_NAMES,
  EXPERIMENTAL_BARCODE_TYPES,
  RECOMMENDED_BARCODE_TYPES,
} from '../../../domain/model/barcode-type';

/** The chosen type; `''` is "None". */
export type BarcodeTypeChoice = BarcodeType | '';

interface Option {
  type: BarcodeType;
  name: string;
}

const toOptions = (types: readonly BarcodeType[]): Option[] =>
  types.map((type) => ({ type, name: BARCODE_TYPE_NAMES[type] }));

/**
 * Dialog to choose the barcode type (F-21, ADR-0017): a search field, "None", the recommended types,
 * then a line and the experimental types with a hint. Tapping a type dismisses with role `confirm`
 * and the {@link BarcodeTypeChoice}; "Cancel" dismisses with role `cancel`.
 */
@Component({
  selector: 'app-barcode-type-picker',
  templateUrl: 'barcode-type-picker.component.html',
  styleUrl: 'barcode-type-picker.component.scss',
  imports: [
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonItemDivider,
    IonLabel,
    IonList,
    IonNote,
    IonText,
    IonTitle,
    IonToolbar,
    TranslocoDirective,
  ],
})
export class BarcodeTypePickerComponent {
  private readonly modalController = inject(ModalController);
  private readonly searchInput = viewChild(IonInput);

  // A plain property, not a signal input: Ionic assigns `componentProps` directly to the instance.
  /** The card's current type. */
  @Input() selected: BarcodeTypeChoice = '';

  readonly query = signal('');
  private readonly normalizedQuery = computed(() => this.query().trim().toLocaleLowerCase());
  readonly recommended = computed(() => this.filter(toOptions(RECOMMENDED_BARCODE_TYPES)));
  readonly experimental = computed(() => this.filter(toOptions(EXPERIMENTAL_BARCODE_TYPES)));

  constructor() {
    addIcons({ checkmark });
  }

  /** The cursor starts in the search field (Ionic fires this for modals). */
  async ionViewDidEnter(): Promise<void> {
    await this.searchInput()?.setFocus();
  }

  onInput(event: CustomEvent<{ value?: string | null }>): void {
    this.query.set(event.detail.value ?? '');
  }

  async choose(type: BarcodeTypeChoice): Promise<void> {
    await this.modalController.dismiss(type, 'confirm');
  }

  async cancel(): Promise<void> {
    await this.modalController.dismiss(undefined, 'cancel');
  }

  /** Matches the shown name or the stored id, ignoring case, spaces and dashes. */
  private filter(options: Option[]): Option[] {
    const query = compact(this.normalizedQuery());
    return options.filter((option) => compact(option.name).includes(query) || compact(option.type).includes(query));
  }
}

function compact(text: string): string {
  return text.toLocaleLowerCase().replace(/[\s\-_]/g, '');
}
