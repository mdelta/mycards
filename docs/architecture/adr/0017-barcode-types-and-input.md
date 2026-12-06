# ADR-0017: Barcode types and input

- Status: accepted
- Date: 2026-11-08, adding cards updated 2026-12-06
- arc42 reference: 1.1 (F-02, F-10, F-13, F-18), 4.2, 6.2

## Decision

- **Scanning only via the camera** (ML Kit, ADR-0010). No import of barcodes from images,
  screenshots or PDFs.
- Manual card creation (F-10) remains possible: the user enters the card ID and selects the
  barcode type.
- [DECIDED] Adding a card (F-18, PO 2026-12-06): the "+" button is the only way to add a card. It
  asks "Scan barcode", "Enter manually" or "Cancel"; the separate scan button in the home toolbar is
  removed. Where no scanner is available (browser build), "+" opens the empty editor directly. A new
  card, scanned or typed, opens with the cursor in the store name, so the user can type right away.
- **All barcode types** are supported – i.e. every type ML Kit can scan. According to ML Kit's
  documentation these are: Codabar, Code 39, Code 93, Code 128, EAN-8, EAN-13, ITF, UPC-A, UPC-E,
  Aztec, Data Matrix, PDF417, QR Code. [DECIDED] Verified against `@capacitor-mlkit/barcode-scanning`:
  its 13 formats map 1:1 (same names) to `BarcodeType`; other formats are rejected.
- [DECIDED] Rendering with `bwip-js`, which supports all types above.
- [DECIDED] Saving trims leading and trailing whitespace from the card ID, the barcode value and
  the other text fields, for typed and scanned values alike (PO, 2026-11-14).

## Implementation (step 3)

- `BarcodeRenderer` is a domain port; `BwipBarcodeRenderer` (infrastructure) maps each type to its
  `bwip-js` symbology and renders SVG. Code 93 is drawn as _Code 93 extended_ so that all printable
  ASCII can be encoded; Code 39 accepts all printable ASCII too and is drawn as _Code 39 extended_
  only when the value needs it (e.g. lowercase letters), otherwise as standard Code 39, and a value
  may have at most 500 encoded symbols (extended Code 39 encodes most other characters as pairs); a Codabar value without start/stop characters gets `A…A`.
- Before saving, the domain checks that the barcode value (or the card ID if no barcode value is set)
  fits the type: allowed characters, length and, for EAN/UPC, the check digit. EAN/UPC values may
  omit the check digit; the renderer adds it. 2D codes accept any non-empty text.
- [DECIDED] While a card is shown, a `PresentationMode` port sets maximum brightness and keeps the
  screen on, implemented with the app's own `BrightnessPlugin.kt` (until 2026-12-02
  `@capacitor-community/screen-brightness`, replaced in ADR-0023) and
  `@capacitor-community/keep-awake`. Both only affect the app's own window; leaving the screen
  restores the user's brightness. Plugin failures never block showing the barcode.

## Consequences

- Every supported type needs a scan → store → render round-trip test.
- Catima import accepts all Catima barcode types; unsupported values are reported to the user.
