# MyCards shared card

Specification of a single shared card (F-22, ADR-0026). Implementation:
`src/app/domain/services/card-share.ts` and `src/app/domain/services/card-share-service.ts`.

## QR code text, version 1

The QR code (type QR Code) contains this JSON document, without line breaks. Characters outside
ASCII are written as `\uXXXX`, so readers don't depend on the QR code's character set.

```json
{
  "format": "mycards-card",
  "version": 1,
  "card": {
    "storeName": "Bakery",
    "cardId": "4006381333931",
    "barcodeType": "EAN_13",
    "note": "Family card",
    "tags": ["Food"],
    "websites": [{ "label": "Offers", "url": "https://example.com/offers" }]
  }
}
```

`card` has the card fields of the [MyCards export format](mycards-backup.md) `storeName`, `cardId`,
`barcodeValue`, `barcodeType`, `note`, `validFrom`, `expiry`, `balance`, `balanceType`, `color`,
`icon`, `homepageUrl`, `shopSearchTerm` and `websites`, with the same rules, plus `tags`: the tag
names, not blank and unique ignoring case. Optional fields are omitted when empty. All other fields
are ignored. No photos.

Reading:

- Text that isn't JSON or has another `format` is an ordinary barcode, and "Scan barcode" opens
  the card editor as before.
- `version` greater than 1: rejected with "created by a newer version". An invalid card: rejected,
  nothing is stored.

## File

A [MyCards export file](mycards-backup.md) (version 2) with exactly one card, its tags and its
photos, named `mycards-card-<store name>.zip` (letters and digits of the store name, `card` if
none). The document has the additional top-level field `"kind": "sharedCard"`. In the card,
`favorite`, `archived` and `showOnLockScreen` are `false`, `sortOrder` is `0`, `createdAt` and
`updatedAt` are the time of sharing, and `lastUsedAt` is omitted. No password.

Older MyCards versions ignore `kind` and import the file as a normal backup.

## Receiving

Both ways go through the same steps (ADR-0026):

1. MyCards looks for a stored card with the same `cardId` and the same barcode value (`barcodeValue`,
   or `cardId` if it has none), whatever the store name.
2. If there is one, it asks **Replace** or **Add copy**; otherwise it asks whether to add the card.
3. **Replace** keeps the stored card's id, `favorite`, `archived`, `showOnLockScreen`, `sortOrder`,
   `createdAt` and `lastUsedAt`, and its photos if the share has none. All other fields and the tags
   come from the share.
4. **Add copy** and a new card get a new id, go to the end of the other cards and have
   `favorite`, `archived` and `showOnLockScreen` off.
5. Tags are matched to stored tags by name, ignoring case, like a normal import.
