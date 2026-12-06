import { Injectable, signal } from '@angular/core';

/**
 * Search text and tag filter of the card list. Shared with the card page, so swiping follows the
 * list as it is shown (F-15, ADR-0021).
 */
@Injectable({ providedIn: 'root' })
export class CardListFilter {
  readonly query = signal('');
  /** Selected tags; a card must have all of them (F-20). In `single` mode at most one. */
  readonly tagIds = signal<readonly string[]>([]);

  get active(): boolean {
    return !!this.query().trim() || this.tagIds().length > 0;
  }

  clear(): void {
    this.query.set('');
    this.tagIds.set([]);
  }
}
