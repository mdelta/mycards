import type { Card } from '../model/card';

/**
 * Card order (F-14, ADR-0021): favorites first, then by the manual `sortOrder` within each group;
 * equal positions fall back to the store name (case-insensitive).
 */
export function compareCards(a: Card, b: Card): number {
  if (a.favorite !== b.favorite) {
    return a.favorite ? -1 : 1;
  }
  return a.sortOrder - b.sortOrder || a.storeName.localeCompare(b.storeName, undefined, { sensitivity: 'base' });
}

/** Position after the last card of the group (`favorite` or not). */
export function nextSortOrder(cards: readonly Card[], favorite: boolean): number {
  return Math.max(-1, ...cards.filter((card) => card.favorite === favorite).map((card) => card.sortOrder)) + 1;
}

/** Sorts the cards and numbers each group from 0, keeping their relative order. */
export function withDenseOrder(cards: readonly Card[]): Card[] {
  const next = { favorite: 0, other: 0 };
  return [...cards].sort(compareCards).map((card) => {
    const group = card.favorite ? 'favorite' : 'other';
    return { ...card, sortOrder: next[group]++ };
  });
}

/**
 * Positions for cards added by a normal import (ADR-0021): a card that replaces a stored card of the
 * same group keeps its position; all others go to the end of their group, in the imported order.
 */
export function placeImportedCards(stored: readonly Card[], imported: readonly Card[]): Card[] {
  const storedById = new Map(stored.map((card) => [card.id, card]));
  const next = { favorite: nextSortOrder(stored, true), other: nextSortOrder(stored, false) };
  return [...imported].sort(compareCards).map((card) => {
    const previous = storedById.get(card.id);
    if (previous && previous.favorite === card.favorite) {
      return { ...card, sortOrder: previous.sortOrder };
    }
    return { ...card, sortOrder: next[card.favorite ? 'favorite' : 'other']++ };
  });
}
