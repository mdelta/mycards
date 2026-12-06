import { Component, Input, computed, inject, signal, viewChild } from '@angular/core';
import type { OnInit } from '@angular/core';
import {
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonText,
  IonTitle,
  IonToolbar,
  ModalController,
} from '@ionic/angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';

import type { Tag } from '../../../domain/model/card';

/** Result of the tag picker: the chosen existing tags and the names of new tags to create. */
export interface TagPickerResult {
  tagIds: string[];
  newNames: string[];
}

const sameName = (a: string, b: string): boolean => a.toLocaleLowerCase() === b.toLocaleLowerCase();

/**
 * Dialog to assign tags (F-19, ADR-0024): existing tags with checkboxes, filtered by the typed name;
 * a typed name no tag has yet can be added as a new tag. Dismisses with role `confirm` and a
 * {@link TagPickerResult}, or with role `cancel`.
 */
@Component({
  selector: 'app-tag-picker',
  templateUrl: 'tag-picker.component.html',
  imports: [
    IonButton,
    IonButtons,
    IonCheckbox,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonText,
    IonTitle,
    IonToolbar,
    TranslocoDirective,
  ],
})
export class TagPickerComponent implements OnInit {
  private readonly modalController = inject(ModalController);
  private readonly nameInput = viewChild(IonInput);

  readonly allTags = signal<Tag[]>([]);
  private initialIds: string[] = [];

  // Plain setters, not signal inputs: Ionic assigns `componentProps` directly to the instance.
  /** All existing tags, sorted by name. */
  @Input() set tags(tags: Tag[]) {
    this.allTags.set(tags);
  }

  /** IDs of the tags the card has now. */
  @Input() set selected(ids: string[]) {
    this.initialIds = ids;
  }

  readonly query = signal('');
  readonly selectedIds = signal<ReadonlySet<string>>(new Set());
  readonly newNames = signal<string[]>([]);

  private readonly trimmedQuery = computed(() => this.query().trim());
  readonly filteredTags = computed(() => {
    const query = this.trimmedQuery().toLocaleLowerCase();
    return this.allTags().filter((tag) => tag.name.toLocaleLowerCase().includes(query));
  });
  readonly filteredNewNames = computed(() => {
    const query = this.trimmedQuery().toLocaleLowerCase();
    return this.newNames().filter((name) => name.toLocaleLowerCase().includes(query));
  });
  /** The typed name, if neither an existing nor an added tag has it yet. */
  readonly creatableName = computed(() => {
    const name = this.trimmedQuery();
    const taken = [...this.allTags().map((tag) => tag.name), ...this.newNames()].some((other) => sameName(other, name));
    return name && !taken ? name : undefined;
  });

  constructor() {
    addIcons({ add });
  }

  /** The cursor starts in the name field, so the user can type right away (Ionic fires this for modals). */
  async ionViewDidEnter(): Promise<void> {
    await this.nameInput()?.setFocus();
  }

  ngOnInit(): void {
    this.selectedIds.set(new Set(this.initialIds));
  }

  onInput(event: CustomEvent<{ value?: string | null }>): void {
    this.query.set(event.detail.value ?? '');
  }

  isSelected(tag: Tag): boolean {
    return this.selectedIds().has(tag.id);
  }

  toggle(tag: Tag, checked: boolean): void {
    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      if (checked) {
        next.add(tag.id);
      } else {
        next.delete(tag.id);
      }
      return next;
    });
  }

  /** Adds the typed name as a new, assigned tag and clears the field. */
  create(): void {
    const name = this.creatableName();
    if (name) {
      this.newNames.update((names) => [...names, name]);
      this.query.set('');
    }
  }

  /** Unchecking a new tag drops it: it is only created on "Done". */
  removeNew(name: string): void {
    this.newNames.update((names) => names.filter((other) => other !== name));
  }

  async done(): Promise<void> {
    const tagIds = this.allTags()
      .filter((tag) => this.selectedIds().has(tag.id))
      .map((tag) => tag.id);
    const result: TagPickerResult = { tagIds, newNames: this.newNames() };
    await this.modalController.dismiss(result, 'confirm');
  }

  async cancel(): Promise<void> {
    await this.modalController.dismiss(undefined, 'cancel');
  }
}
