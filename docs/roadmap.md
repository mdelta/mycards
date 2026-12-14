# Roadmap

Ideas for releases after 1.0. An idea gets a version number only after it has been clarified with
the product owner and recorded in [arc42](architecture/arc42.md), an ADR and the
[implementation plan](implementation-plan.md).

| ID   | Feature                                  | Version     |
| ---- | ---------------------------------------- | ----------- |
| RM-1 | Show the right card at a shop's location | Not planned |
| RM-2 | Archive cards                            | Not planned |
| RM-3 | Quick share a single card                | Not planned |

## RM-1: Show the right card at a shop's location

**Idea:** MyCards uses the phone's location to show the card of the shop the user is in. A card can
have several saved locations, for example the branches of a supermarket chain where the user shops.

**Affected decisions:** MyCards has no location permission today (ADR-0005), and the privacy policy
and the Play data safety form say so. This feature changes both.

**Open questions:**

- How it shows the card: a notification, the Quick Settings tile, or only when the app is opened.
- Foreground location only (when the app is open) or background location (geofences). Google Play
  reviews background location separately and requires a justification.
- How locations are saved: the current location in the shop, a point on a map, or an address.
- Radius and what happens when several cards match one place.
- Whether locations are included in the MyCards backup. Catima has no location field.
- Battery use and whether the feature is off by default.

## RM-2: Archive cards

**Idea:** cards that are no longer used, for example gift cards that are used up or expired, can be
archived. They disappear from the card list but are kept, so they can be restored.

**Already there:** every card has an `archived` flag. It is saved, kept in the MyCards backup and
read from and written to Catima's `archive` column. Archived cards are left out of the lock-screen
tile. The app has no way to set the flag yet, and the card list still shows archived cards.

**Open questions:**

- Where archived cards are shown: a separate "Archive" screen, or a filter in the card list.
- Archiving by hand only, or also suggested or done automatically after the expiry date, or when
  the balance is 0.
- Whether archived cards still count for swiping, search and the tag filter.
- Whether archived cards can be deleted in one step, for example "delete all archived cards".

## RM-3: Quick share a single card

**Idea:** send one card to another device, for example to share a family loyalty card, without
exporting and importing a whole backup.

**Affected decisions:** MyCards has no backend (arc42 section 3), so sharing has to work directly
between the devices or through another app.

**Open questions:**

- How the card is sent: a QR code that the other phone scans with MyCards, a file (for example a
  one-card MyCards backup) sent through the share sheet, or a link.
- Whether the receiving device needs MyCards, or Catima and other apps should be able to read it.
- Which fields are included: photos, tags, notes and balance, or only store name and barcode.
- What happens when the receiver already has the card: add a copy, update it, or ask.
- Whether a shared card needs a password, like the encrypted backup.
