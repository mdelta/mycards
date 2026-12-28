import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import { TranslocoService } from '@jsverse/transloco';

import type { BackupContent } from '../domain/services/backup-document';
import type { ReceiveChoice } from '../domain/services/card-share-service';
import { CardShareService } from '../domain/services/card-share-service';

/**
 * Receiving a shared card from a QR code or an imported file (F-22, ADR-0026): asks "Add", or
 * "Replace" / "Add copy" if the same card is stored, then opens the stored card.
 */
@Injectable({ providedIn: 'root' })
export class ReceiveSharedCard {
  private readonly share = inject(CardShareService);
  private readonly alerts = inject(AlertController);
  private readonly toasts = inject(ToastController);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);

  /** Resolves to whether the card was stored. */
  async receive(content: BackupContent): Promise<boolean> {
    const [card] = content.cards;
    const existing = await this.share.findSameCard(content);
    const alert = await this.alerts.create({
      header: this.t(existing ? 'existsHeader' : 'addHeader'),
      message: existing
        ? this.t('existsMessage', { storeName: existing.storeName, cardId: card.cardId })
        : this.t('addMessage', { storeName: card.storeName, cardId: card.cardId }),
      buttons: [
        { text: this.t('cancel'), role: 'cancel' },
        ...(existing ? [{ text: this.t('addCopy'), role: 'add' }] : []),
        existing ? { text: this.t('replace'), role: 'replace' } : { text: this.t('add'), role: 'add' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'add' && role !== 'replace') {
      return false;
    }
    const stored = await this.share.receive(content, role as ReceiveChoice);
    const toast = await this.toasts.create({
      message: this.t(role === 'replace' ? 'replaced' : 'added', { storeName: stored.storeName }),
      duration: 4000,
    });
    await toast.present();
    await this.router.navigate(['/cards', stored.id]);
    return true;
  }

  private t(key: string, params?: Record<string, unknown>): string {
    return this.transloco.translate(`receiveCard.${key}`, params);
  }
}
