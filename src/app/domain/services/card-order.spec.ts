import { aCard } from '../../../testing/card-builder';

import { compareCards, nextSortOrder, placeImportedCards, withDenseOrder } from './card-order';

describe('compareCards', () => {
  it('puts favorites first, then sorts equal positions by store name ignoring case', () => {
    const cards = [
      aCard({ storeName: 'beta' }),
      aCard({ storeName: 'Zeta', favorite: true }),
      aCard({ storeName: 'alpha' }),
      aCard({ storeName: 'Gamma', favorite: true }),
    ];

    const names = [...cards].sort(compareCards).map((c) => c.storeName);

    expect(names).toEqual(['Gamma', 'Zeta', 'alpha', 'beta']);
  });

  it('sorts by the manual position within each group, never a card above the favorites', () => {
    const cards = [
      aCard({ storeName: 'A', sortOrder: 0 }),
      aCard({ storeName: 'B', sortOrder: 1, favorite: true }),
      aCard({ storeName: 'C', sortOrder: 5, favorite: true }),
      aCard({ storeName: 'D', sortOrder: -1 }),
    ];

    expect([...cards].sort(compareCards).map((c) => c.storeName)).toEqual(['B', 'C', 'D', 'A']);
  });

  it('places the next card after the last one of its group', () => {
    const cards = [aCard({ sortOrder: 4 }), aCard({ sortOrder: 9, favorite: true })];

    expect(nextSortOrder(cards, false)).toBe(5);
    expect(nextSortOrder(cards, true)).toBe(10);
    expect(nextSortOrder([], true)).toBe(0);
  });

  it('numbers each group from 0 in order', () => {
    const cards = [
      aCard({ id: 'a', sortOrder: 7 }),
      aCard({ id: 'b', sortOrder: 3, favorite: true }),
      aCard({ id: 'c', sortOrder: 2 }),
    ];

    expect(withDenseOrder(cards).map((c) => [c.id, c.sortOrder])).toEqual([
      ['b', 0],
      ['c', 0],
      ['a', 1],
    ]);
  });

  it('keeps the position of replaced cards and appends new ones to their group', () => {
    const stored = [
      aCard({ id: 'a', sortOrder: 0 }),
      aCard({ id: 'b', sortOrder: 1 }),
      aCard({ id: 'f', sortOrder: 0, favorite: true }),
    ];
    const imported = [
      aCard({ id: 'n2', sortOrder: 1 }),
      aCard({ id: 'b', sortOrder: 5, storeName: 'Changed' }),
      aCard({ id: 'n1', sortOrder: 0 }),
      aCard({ id: 'a', sortOrder: 2, favorite: true }),
    ];

    expect(placeImportedCards(stored, imported).map((c) => [c.id, c.sortOrder])).toEqual([
      ['a', 1],
      ['n1', 2],
      ['n2', 3],
      ['b', 1],
    ]);
  });
});
