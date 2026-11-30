import { Injectable, signal } from '@angular/core';

/**
 * Search text and tag filter of the card list. Shared with the card page, so swiping follows the
 * list as it is shown (F-15, ADR-0021).
 */
@Injectable({ providedIn: 'root' })
export class CardListFilter {
  readonly query = signal('');
  readonly tagId = signal<string | undefined>(undefined);

  get active(): boolean {
    return !!this.query().trim() || this.tagId() !== undefined;
  }

  clear(): void {
    this.query.set('');
    this.tagId.set(undefined);
  }
}
