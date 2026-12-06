import type { Card } from '../model/card';

/** Case-insensitive search over store name, card ID and note; optionally only cards with all `tagIds`. */
export function filterCards(cards: Card[], query: string, tagIds: readonly string[] = []): Card[] {
  const needle = query.trim().toLocaleLowerCase();
  return cards.filter(
    (card) =>
      tagIds.every((tagId) => card.tagIds.includes(tagId)) &&
      (!needle ||
        [card.storeName, card.cardId, card.note].some((value) => value?.toLocaleLowerCase().includes(needle))),
  );
}
