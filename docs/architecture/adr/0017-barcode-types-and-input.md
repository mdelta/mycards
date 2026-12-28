# ADR-0017: Barcode types and input

- Status: accepted
- Date: 2026-11-08, adding cards updated 2026-12-06, experimental types added 2026-12-21
- arc42 reference: 1.1 (F-02, F-10, F-13, F-18, F-21), 4.2, 6.2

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
- [DECIDED] **Experimental barcode types (F-21, PO 2026-12-21):** besides the 13 *recommended* types
  above, the user can choose every other real barcode type `bwip-js` draws (91 types, e.g. GS1
  DataBar, GS1-128, Code 11, MSI, Micro QR Code, MaxiCode, DotCode, postal codes). Left out are the
  custom/test symbologies (`raw`, `daft`, `symbol`), the GS1 composite add-on part alone (`gs1-cc`),
  the variants the recommended types already use (`code39ext`, `code93`) and the beta
  `d3aqr`, which needs a category option MyCards has no field for. Experimental types
  can't be scanned (ML Kit reads only the recommended 13), shop scanners may not read them, and
  Catima doesn't know them.
- [DECIDED] **Barcode type picker (PO 2026-12-21):** the editor opens a dialog like the tag picker
  (ADR-0024): a search field, "None", the 13 recommended types, then a line and the experimental
  types with a hint that they are experimental (that MyCards can't scan them and shop scanners
  may not read them; the hint leaves Catima out, PO 2026-12-23). Types are shown by name (e.g. "Code 128"), not by
  their stored id (`CODE_128`). Tapping a type selects it and closes the dialog.
- [DECIDED] **Catima export (PO 2026-12-21):** if cards have an experimental type, the export asks
  "Change to QR Code" (same value) or "Export without barcode type"; this applies to the file only,
  the cards in MyCards stay unchanged. Without such cards, nothing is asked. Catima import accepts
  only the 13 recommended types.
- [DECIDED] (2026-12-26) "Scan barcode" also receives a **shared card** (ADR-0026): a QR code with a
  MyCards card document asks to add the card instead of opening the editor.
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
- [DECIDED] Experimental types have no own rules: `CardService` draws the barcode once before saving
  and rejects the value if `bwip-js` can't encode it. Their ids are stored like the recommended ones
  (upper case, e.g. `GS1_DATABAR_EXPANDED`) and mapped to the `bwip-js` name by the renderer. Royal
  Mail Mailmark and rMQR need a symbol size; the renderer tries the sizes from small to large and
  uses the first that fits. A MyCards backup with experimental types can't be restored by older MyCards versions.
- [DECIDED] While a card is shown, a `PresentationMode` port sets maximum brightness and keeps the
  screen on, implemented with the app's own `BrightnessPlugin.kt` (until 2026-12-02
  `@capacitor-community/screen-brightness`, replaced in ADR-0023) and
  `@capacitor-community/keep-awake`. Both only affect the app's own window; leaving the screen
  restores the user's brightness. Plugin failures never block showing the barcode.

## Consequences

- Every recommended type needs a scan → store → render round-trip test; every experimental type
  needs a render test with a sample value.
- Catima import accepts all Catima barcode types; unsupported values are reported to the user.
