# ADR-0026: Share a single card

- Status: accepted
- Date: 2026-12-26
- arc42 reference: 1.1 (F-22), 3.1, 6.3

## Context

Roadmap item RM-3 (version 1.2): send one card to another person, for example a family loyalty
card, without exporting and importing a whole backup. MyCards has no backend of its own
(arc42 section 2), so a card has to travel directly between the phones or through another app.

## Options

- Transfer: (a) a QR code that the other phone scans; (b) a file sent through the Android share
  sheet (Quick Share, e-mail, chat apps); (c) a link or text in a chat.
- QR content: (a) MyCards-only text; (b) a web link with the card data after `#`, which opens
  MyCards through an Android App Link and needs a verification file on the web server.
- Receiving a file: (a) through **Import**, like a backup; (b) also by tapping the file and choosing
  "Open with MyCards" (Android intent filter, native changes).
- Receiver already has the card: (a) always add; (b) ask "Replace" or "Add copy"; (c) replace.

## Decision

- [DECIDED] (PO 2026-12-26) The card screen gets a **share button** with two choices:
  - **Show QR code:** the card as MyCards-only text in a QR code; the other phone scans it with
    "+" → "Scan barcode". The phone's camera app only shows the text. All card details except
    photos and the custom icon image, which do not fit into a QR code.
  - **Send as file:** a MyCards file with this one card and its photos, through the Android share
    sheet. Quick Share, e-mail and chat apps are targets of that sheet, so they need no own code.
- [DECIDED] **Shared details:** store name, card ID, barcode value and type, note, balance and unit,
  valid-from and expiry date, color, icon, homepage, further websites, shop search term and the
  names of the card's tags. **Not shared** are the sender's own settings: favorite, archived,
  lock-screen tile, position in the list and the dates of creation and last use.
- [DECIDED] **No password** for a shared card: the user starts each share and sees the QR code.
- [DECIDED] **Receiving a file goes through Import** (PO 2026-12-26), no native change. Import detects
  a shared card from the file; "Clean import" doesn't apply to it.
- [DECIDED] **Same card** (PO 2026-12-26): a stored card with the same card ID and the same barcode
  value, whatever its store name. If there is one, MyCards asks **Replace** or **Add copy**;
  otherwise it asks whether to add the card.
- [DECIDED] **Replace** (PO 2026-12-26) keeps the receiver's own settings (favorite, archived,
  lock-screen tile, position, creation and last-use date) and keeps the receiver's photos if the
  share has none, such as a QR code. Everything else, including the tags, comes from the share.
- [DECIDED] **Add copy** and a new card get a new id and go to the end of the other cards; favorite,
  archived and lock-screen tile are off. Tags are matched by name, like an import (ADR-0004).
- [DECIDED] Formats in [formats/mycards-shared-card.md](../../formats/mycards-shared-card.md): the
  QR text is a small JSON document with only ASCII characters; the file is a MyCards backup
  (version 2) with one card and a marker.
- [DECIDED] Sending as plain text (for a chat) is left out for 1.2: the receiver would need a
  "paste" step; the file covers e-mail and chat.

## Consequences

- A QR code can hold about 2.3 KB here; a card with a very long note or many websites doesn't fit,
  and MyCards suggests sending it as a file.
- Older MyCards versions import a shared file as a normal backup (one card, replaced by id).
- No new permission and no native code. Sharing is started by the user, so the Play data safety
  form is unchanged; the privacy policy describes it.
- Quick Share and e-mail can only be tested on a real phone.
