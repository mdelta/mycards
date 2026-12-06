# ADR-0021: Manual card order and swiping between cards

- Status: accepted
- Date: 2026-11-27
- arc42 reference: 1.1 (F-14, F-15, F-20), 5, 8

## Context

The PO wants to sort cards by hand (F-14): favorites always stay above the other cards, and both
groups can be ordered by drag and drop in the card list. On the card screen, swiping left or right
should show the next or previous card in that order (F-15). Until now the list was sorted by
favorite, then store name.

## Options

- Starting sort mode: (a) a "Sort" button that shows drag handles, "Done" ends it; (b) long press;
  (c) handles always visible.
- New card and favorite change: (a) end of the group; (b) start of the group.
- Search and tag filter: (a) sorting only without a filter, swiping follows the filtered list;
  (b) sorting the filtered list, swiping over all cards.
- Export/import: (a) MyCards format stores and restores the order, Catima export uses it, Catima
  import appends; (b) order not exported.
- End of the list while swiping: (a) stop at the first and last card; (b) wrap around.

## Decision

All (a), PO decision 2026-11-27:

- Each card has an integer `sortOrder`, its position within its group (favorites, other cards).
  The list is sorted by favorite first, then `sortOrder`; equal positions fall back to the store
  name. The SQLite migration to version 3 numbers existing cards in the previous order (store name
  per group), so nothing moves for the user.
- A "Sort" button in the list toolbar (shown with two or more cards) starts sort mode; it clears
  search and tag filter. Favorites and other cards are two separate Ionic reorder groups, so a card
  cannot leave its group. Each drop stores the new order of that group at once; "Done" ends sort
  mode. Reordering is not an edit: `updatedAt` stays unchanged.
- New cards and cards that become or stop being favorites go to the end of their (new) group.
- Swiping on the card screen follows the list as shown, including search and tag filter (shared
  filter state), and stops at the first and last card. The new card replaces the current page, so
  Back returns to the list; the screen stays at full brightness. A short "Card x of y" line shows
  the position. If the card no longer matches the filter, all cards are used.
- Swiping can be turned off under Settings → "Card screen" → "Swipe between cards"; it is on by
  default (PO 2026-11-29). The setting is stored with the other settings (ADR-0019), not exported.
- MyCards export writes the cards in list order with `sortOrder`; a clean import restores it,
  a normal import keeps the position of a replaced card in the same group and appends new cards to
  the end of their group in file order. Files without `sortOrder` are ordered by store name.
- Catima export writes the cards in list order (ids `1`, `2`, …); Catima imports append to the end
  of each group in file order.
- The lock-screen tile (ADR-0006) uses the same order.

Tag filter with several tags (F-20, PO 2026-12-06):

- Settings → new group "Card list" → "Tag filter": "One tag" (default, behavior as before: a tap
  selects a tag and replaces the selection, a second tap clears it) or "Several tags (cards with
  all of them)": each tap adds or removes a tag, the list shows only cards that have all selected
  tags, and without a selected tag all cards. No extra "Clear" chip.
- The shared filter state holds a list of tag IDs, so swiping follows the list in both modes.
- Changing the setting clears the selected tags. The setting is stored with the other settings
  (ADR-0019), not exported.

## Consequences

- Data model, backup format (optional field, version stays 2) and SQLite schema change.
- Sort mode is a separate list without links, so tapping or scrolling never starts a drag in the
  normal list.
- Presentation mode counts `enter()`/`exit()` calls, since the next card's page opens before the old
  one closes.
- Swiping is a horizontal gesture on the card screen; vertical scrolling of the details still works.
