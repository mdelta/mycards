import { AsyncPipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import type { ViewWillEnter, ViewWillLeave } from '@ionic/angular';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonText, IonTitle, IonToolbar } from '@ionic/angular';
import { TranslocoDirective } from '@jsverse/transloco';

import type { Card } from '../../../domain/model/card';
import { CardService } from '../../../domain/services/card-service';
import { PRESENTATION_MODE } from '../../../infrastructure/providers';
import { PhotoUrlPipe } from '../../photo-url.pipe';
import { PhotoViewer } from '../../photo-viewer/photo-viewer';

/**
 * Front and back photos of a card, opened from the card screen with "Show photos" (F-17,
 * ADR-0024). Keeps the screen bright, as on the card screen.
 */
@Component({
  selector: 'app-card-photos',
  templateUrl: 'card-photos.page.html',
  styleUrl: 'card-photos.page.scss',
  imports: [
    AsyncPipe,
    PhotoUrlPipe,
    IonBackButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonText,
    IonTitle,
    IonToolbar,
    TranslocoDirective,
  ],
})
export class CardPhotosPage implements ViewWillEnter, ViewWillLeave {
  private readonly cardService = inject(CardService);
  private readonly presentation = inject(PRESENTATION_MODE);
  private readonly viewer = inject(PhotoViewer);

  /** Route parameter. */
  readonly id = input.required<string>();

  readonly card = signal<Card | undefined>(undefined);
  readonly loaded = signal(false);
  readonly photos = computed(() => this.card()?.photos.filter((photo) => photo.role !== 'icon') ?? []);

  async ionViewWillEnter(): Promise<void> {
    void this.presentation.enter();
    this.card.set(await this.cardService.get(this.id()));
    this.loaded.set(true);
  }

  /** Opens the tapped photo full screen (F-26, ADR-0024). */
  openPhoto(index: number): Promise<void> {
    return this.viewer.open(this.photos(), index);
  }

  ionViewWillLeave(): void {
    void this.presentation.exit();
  }
}
