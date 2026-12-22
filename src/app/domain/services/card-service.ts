import { isRecommendedBarcodeType } from '../model/barcode-type';
import type { Card, Tag } from '../model/card';
import type { BarcodeRenderer } from '../ports/barcode-renderer';
import type { CardRepository } from '../ports/card-repository';
import type { Clock } from '../ports/clock';
import type { IdGenerator } from '../ports/id-generator';

import { barcodeValueOf } from './barcode-value';
import type { CardDraft, CardValidationError } from './card-draft';
import { normalizeCardDraft, validateCardDraft } from './card-draft';
import { filterCards } from './card-filter';
import { compareCards, nextSortOrder } from './card-order';

export class InvalidCardError extends Error {
  constructor(readonly errors: CardValidationError[]) {
    super(`Invalid card: ${errors.join(', ')}`);
  }
}

export class InvalidCardOrderError extends Error {
  constructor() {
    super('Invalid card order');
  }
}

export class CardNotFoundError extends Error {
  constructor(readonly id: string) {
    super(`Card not found: ${id}`);
  }
}

/** Use cases for managing cards (F-01, F-10; arc42 5.1). */
export class CardService {
  constructor(
    private readonly repository: CardRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly renderer?: BarcodeRenderer,
  ) {}

  async list(query = '', tagIds: readonly string[] = []): Promise<Card[]> {
    return filterCards(await this.repository.findAll(), query, tagIds).sort(compareCards);
  }

  /** Tags in use, sorted by name (F-07). */
  async listTags(): Promise<Tag[]> {
    return (await this.repository.findAllTags()).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Returns the tag with this name (ignoring case), creating it if needed. */
  async ensureTag(name: string): Promise<Tag> {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error('Tag name is required');
    }
    const existing = (await this.repository.findAllTags()).find(
      (tag) => tag.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase(),
    );
    if (existing) {
      return existing;
    }
    const tag = { id: this.ids.newId(), name: trimmed };
    await this.repository.saveTag(tag);
    return tag;
  }

  get(id: string): Promise<Card | undefined> {
    return this.repository.findById(id);
  }

  async create(draft: CardDraft): Promise<Card> {
    const now = this.clock.now();
    const normalized = normalizeCardDraft(draft);
    const favorite = normalized.favorite ?? false;
    const card: Card = {
      storeName: '',
      cardId: '',
      favorite,
      archived: false,
      showOnLockScreen: false,
      tagIds: [],
      websites: [],
      photos: [],
      ...normalized,
      sortOrder: nextSortOrder(await this.repository.findAll(), favorite),
      id: this.ids.newId(),
      createdAt: now,
      updatedAt: now,
    };
    return this.store(card);
  }

  async update(id: string, draft: CardDraft): Promise<Card> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new CardNotFoundError(id);
    }
    const card = { ...existing, ...normalizeCardDraft(draft), updatedAt: this.clock.now() };
    if (card.favorite !== existing.favorite) {
      // A card that becomes or stops being a favorite goes to the end of its new group (ADR-0021).
      card.sortOrder = nextSortOrder(await this.repository.findAll(), card.favorite);
    }
    return this.store(card);
  }

  /**
   * Stores a new manual order for one group (F-14, ADR-0021): `ids` must list every card of the
   * favorites or of the other cards exactly once. Not an edit, so `updatedAt` stays unchanged.
   */
  async reorder(ids: readonly string[]): Promise<void> {
    const cards = await this.repository.findAll();
    const first = cards.find((card) => card.id === ids[0]);
    const group = cards.filter((card) => card.favorite === first?.favorite);
    if (!first || new Set(ids).size !== ids.length || ids.length !== group.length) {
      throw new InvalidCardOrderError();
    }
    const byId = new Map(group.map((card) => [card.id, card]));
    const changed: Card[] = [];
    for (const [sortOrder, id] of ids.entries()) {
      const card = byId.get(id);
      if (!card) {
        throw new InvalidCardOrderError();
      }
      if (card.sortOrder !== sortOrder) {
        changed.push({ ...card, sortOrder });
      }
    }
    if (changed.length) {
      await this.repository.saveAll(changed);
    }
  }

  /** Makes a card a favorite or a normal card (F-17); it goes to the end of its new group (ADR-0021). */
  async setFavorite(id: string, favorite: boolean): Promise<Card> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new CardNotFoundError(id);
    }
    if (existing.favorite === favorite) {
      return existing;
    }
    const sortOrder = nextSortOrder(await this.repository.findAll(), favorite);
    return this.store({ ...existing, favorite, sortOrder, updatedAt: this.clock.now() });
  }

  /** Records that the card was shown (`lastUsedAt`); not an edit, so no validation and no `updatedAt`. */
  markUsed(id: string): Promise<void> {
    return this.repository.updateLastUsed(id, this.clock.now());
  }

  delete(id: string): Promise<void> {
    return this.repository.delete(id);
  }

  private async store(card: Card): Promise<Card> {
    const errors = validateCardDraft(card);
    if (errors.length) {
      throw new InvalidCardError(errors);
    }
    if (!(await this.canDraw(card))) {
      throw new InvalidCardError(['barcodeValueInvalid']);
    }
    await this.repository.save(card);
    return card;
  }

  /** Experimental types have no value rules (ADR-0017): a value fits if `bwip-js` can draw it. */
  private async canDraw(card: Card): Promise<boolean> {
    if (!card.barcodeType || isRecommendedBarcodeType(card.barcodeType) || !this.renderer) {
      return true;
    }
    try {
      await this.renderer.toSvg(card.barcodeType, barcodeValueOf(card));
      return true;
    } catch {
      return false;
    }
  }
}
