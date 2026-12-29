import { Injectable, inject } from '@angular/core';
import { ModalController } from '@ionic/angular';

import type { Photo } from '../../domain/model/card';

import { PhotoViewerComponent } from './photo-viewer.component';

/** Opens a card's photos full screen (F-26, ADR-0024); Back closes the modal. */
@Injectable({ providedIn: 'root' })
export class PhotoViewer {
  private readonly modals = inject(ModalController);

  async open(photos: Photo[], start: number): Promise<void> {
    const modal = await this.modals.create({
      component: PhotoViewerComponent,
      componentProps: { photos, start },
      cssClass: 'photo-viewer',
    });
    await modal.present();
  }
}
