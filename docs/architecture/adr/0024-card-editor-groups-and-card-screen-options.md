# ADR-0024: Card editor groups and card screen options

- Status: accepted
- Date: 2026-12-02, tag picker added 2026-12-06, photo viewer added 2026-12-28
- arc42 reference: 1.1 (F-16, F-17, F-19, F-26), 5

## Context

The PO wants the card editor sorted by importance (F-16): store name, card ID, barcode, appearance
and tags first; then the switches favorite and show on lock screen; then photos and links; and
finally note, validity and balance. Required fields and the two special icon choices (first letter,
own image) should stand out. On the card screen (F-17), a card should be easy to make a favorite,
and a setting should decide whether the front and back photos are shown.

## Options

- Names of the new groups: (a) "Card", "Quick access", "More details"; (b) "Basics", "Options",
  "Additional information".
- Required fields: (a) asterisk after the label and a "* Required" note at the top; (b) "(required)"
  after the label.
- Special icon choices: (a) their own row labelled "From the card", a divider, then the built-in
  icons; (b) same row with a highlighted background.
- Favorite on the card screen: (a) star in the top bar next to Edit, filled for favorites; (b) star
  button below the barcode.
- Photo setting: default (a) "Show in card view"; (b) "Show via button"; (c) "Don't show".
- Delivery: (a) two PRs, editor first; (b) one PR.

## Decision

All (a), PO decision 2026-12-02:

- Editor groups, top to bottom: **Card** (store name, card ID, barcode type, barcode value),
  **Appearance** (color, icon), **Tags**, **Quick access** (favorite, show on lock screen),
  **Photos**, **Links** (homepage, websites, shop search term), **More details** (note, valid from,
  expiry date, balance, balance unit).
- Store name and card ID, the only required fields, get a red asterisk after their label and the
  form starts with a "* Required" note. Screen readers hear "required" instead of the asterisk.
  Validation itself is unchanged: errors still show when saving.
- The icon picker starts with a row labelled "From the card" (first letter, own image), followed by
  a divider and the built-in icons. All choices stay one radio group.
- Long labels of switches wrap instead of being cut off (all pages, e.g. "Swipe between cards").
- The card screen has a star button next to Edit; it is filled for favorites and switches the
  favorite flag at once. As in the editor, the card moves to the end of its new group (ADR-0021).
- Settings → "Card screen" → "Front and back photos": "Don't show", "Show in card view" (default,
  the behavior so far) or "Show via button". With "Show via button", a "Show photos" row next to
  "Find shop on map" (only for cards with a front or back photo) opens a page with both photos
  large; Back returns to the card. The setting is stored with the other settings (ADR-0019), not
  exported.
- Step R-G (editor, wrapping) and step R-H (card screen) are separate PRs, each tested on the
  emulator before the next.

Tag picker (F-19, PO 2026-12-06):

- The Tags group keeps the multi-select "Tags". The row below, renamed from "New tag" to
  "Add tags", opens a dialog: a "Tag name" field, then all tags with checkboxes (assigned ones
  checked), sorted A–Z. Typing filters the list (contains, ignoring case). If no tag has exactly
  the typed name, a "Create tag "…"" row adds it as a new, checked tag. The dialog opens with the
  cursor in "Tag name" (PO 2026-12-06).
- Changes apply only on "Done"; new tags are created then, so "Cancel" leaves no unused tags.

Photo viewer (F-26, RM-9, PO 2026-12-28):

- Tapping a photo on the card screen or on the photo page opens a full-screen viewer on black,
  showing all photos of the card except the icon image. ✕ or Back closes it; the card screen below
  keeps full brightness.
- Pinch zooms up to 5×; a double tap zooms in to 2.5× at the tapped point, or back out. While
  zoomed, one finger moves the photo, which stops at its edges.
- Without zoom, swiping left or right shows the next or previous photo; "1 of 2" shows where you
  are. Swipe between cards (ADR-0021) only works on the card screen, not in the viewer.
- Zoom and pan are written with pointer events in TypeScript; no new library.

## Consequences

- No change to the data model, backup format or database.
- The photo page is a new route under the card screen; while it is open, the screen keeps full
  brightness, as presentation mode counts `enter()`/`exit()` calls (ADR-0021).
- The user manual describes the new groups, the star, the photo setting and the photo viewer.
