# MyCards – Implementation Plan

> **Status: DRAFT for discussion.** Order and scope are proposals until the product owner approves
> them. Each step is one (or a few) pull requests that reference the arc42 sections and ADRs they
> implement. Points that need a decision are marked **[DECIDE]**.

## 1. Development principles

| Principle                      | How it is applied                                                                                                                                                                                                                                                                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TDD                            | Domain services, mappers, format readers/writers and validators are written test-first (red → green → refactor). UI and thin platform adapters are tested after the fact where TDD adds little.                                                                                                                                             |
| SOLID / separation of concerns | Layers from arc42 §5.2. The domain defines ports (interfaces); infrastructure implements them; UI only talks to domain services. Ports are bound to adapters with Angular `InjectionToken`s (dependency inversion), so tests can use in-memory fakes. One service per responsibility (e.g. `CardService`, `ExportService`, `CatimaMapper`). |
| Thin UI                        | Pages are containers that call services; reusable components are presentational (inputs/outputs only). No business rules in templates or pages.                                                                                                                                                                                             |
| Unit test coverage             | Soft goal: ≥ 80 % line coverage. CI measures coverage with Vitest (`@vitest/coverage-v8`) and shows it in the job summary. [DECIDED] CI only reports coverage and never fails because of it.                                                                                                                                                |
| Test pyramid                   | Many unit tests (Vitest), a few Playwright e2e flows against the web build, and a manual device checklist for native features (camera, lock screen, brightness).                                                                                                                                                                            |
| Definition of done per step    | Tests written/updated, lint + coverage green in CI, arc42/ADR updated if a decision changed, PR cites arc42/ADR.                                                                                                                                                                                                                            |

### Accepted trade-offs

- Native code (Kotlin lock-screen plugin, ML Kit, camera) cannot be covered by Vitest. Adapters
  around Capacitor plugins stay thin and are tested with mocked plugins; real behaviour is checked
  on an emulator/device.
- Ionic page templates are covered by e2e tests rather than by unit tests, which keeps the unit
  coverage number meaningful.
- Coverage excludes generated and bootstrap files (`main.ts`, environment files).

## 2. Steps (most important first)

Ordering follows the Must requirements (arc42 §1.1) and the quality goals (§1.2: speed of
presentation, privacy, data safety, maintainability, offline).

### Step 1 – Quality gates

- Coverage reporting in CI (see §1), shared test helpers (card builder, in-memory repository).
- Done when: CI shows coverage; `compareCards` and existing tests run through the new helpers.

### Step 2 – Storage and manual cards (F-01, F-04, F-10, F-12; ADR-0003, ADR-0016)

- Domain: `CardService` (create/update/delete, validation: store name and card ID required,
  balance not negative, expiry not before valid-from), `Clock`/`IdGenerator` ports for
  deterministic tests. Barcode value validation per type moved to step 3, together with rendering.
- Infrastructure: SQLite repository with a versioned schema and migrations for the full ADR-0016
  model (cards, tags, websites, photo references), so later steps add UI, not tables.
- UI: card list (favorites first, search by store name), card editor (Ionic forms), delete with
  confirmation, empty state.
- e2e: create → list → edit → delete in the web build.
- [DECIDED] SQLite plugin: `@capacitor-community/sqlite` (needs the `jeep-sqlite`
  WebAssembly fallback for browser/e2e).

### Step 3 – Card presentation (F-03, quality goal 1; ADR-0017)

- Domain: `BarcodeRenderer` port; barcode value/type validation rules per type.
- Infrastructure: `bwip-js` adapter rendering to SVG/canvas for all ADR-0017 types.
- UI: card detail screen with large barcode, card ID as text, max brightness and screen kept awake
  while open, update `lastUsedAt`.
- Performance check against the §10 scenario (app start → barcode ≤ 2 s); first quality scenario
  written into arc42 §10.
- Tests: render round-trip for every barcode type (ADR-0017 consequence).
- [DECIDED] `bwip-js` (ADR-0017); `@capacitor-community/screen-brightness` and
  `@capacitor-community/keep-awake` behind a `PresentationMode` port (ADR-0017). Brightness moved
  to the app's own `BrightnessPlugin.kt` with Capacitor 9 (ADR-0023).

### Step 4 – Camera scanning (F-02, F-13; ADR-0010, ADR-0017)

- Infrastructure: ML Kit scanner adapter; mapping ML Kit formats → `BarcodeType`.
- UI: scan button → camera → editor pre-filled with value and type; ~~permission denied handling~~
  not needed: Google's scanner UI needs no camera permission. Instead: "scanner downloading" and
  "scan failed" messages; cancel returns silently.
- Final check of the supported barcode list against the plugin; ADR-0017 updated.
- [DECIDED] Plugin `@capacitor-mlkit/barcode-scanning` with the ready-made `scan()` UI (ADR-0010).

### Step 5 – Export and import, own format (F-05, F-11, quality goal 3; ADR-0004)

- Format specification in `docs/` (versioned JSON + photos folder in a ZIP, optional AES-256
  password).
- Domain: `BackupService` (export, read, restore), overwrite-by-id import and "clean import" setting.
- Infrastructure: ZIP library adapter, Android file picker / share sheet adapter.
- Tests: export → import round trip, wrong password, newer format version, clean vs. normal import.
- [DECIDED] ZIP library `@zip.js/zip.js` with AES-256 (ADR-0004).
- [DECIDED] Import via `@capawesome/capacitor-file-picker`; export via `@capacitor/filesystem` +
  `@capacitor/share` (share sheet only, no "Save as" dialog; ADR-0004).
- Format: [formats/mycards-backup.md](formats/mycards-backup.md). Photos (step 7) and tags (step 6)
  are added to the format in those steps.

### Step 6 – Card details: tags, color, icon, links, shop search (F-06, F-07, F-12; ADR-0005)

- Tags (filter in list), color and icon, homepage URL and extra websites (open in browser).
- Shop search: build a `geo:0,0?q=<search term>` intent so the user's map app opens
  (Google Maps or an OSM app); no location permission.
- Tests: URL validation, search term default (= store name), intent URL building.
- [DECIDED] Icon: first letter by default, or an icon from a built-in Ionic icon list; a custom
  image follows with photos in step 7. Color: fixed palette of 12 (ADR-0016).
- [DECIDED] `@capacitor/app-launcher` opens links and the map app, with an OpenStreetMap web
  fallback (ADR-0005).
- Export format version 2 adds tags and websites; version 1 files still import
  ([format spec](formats/mycards-backup.md)).

### Step 7 – Photos (F-09; ADR-0003)

- Take/choose photos (front/back/other), store as compressed files in the app sandbox,
  reference from SQLite, include in export (Step 5 format already has the folder).
- Risk mitigation for the Auto Backup quota (arc42 §11.1): size limit/compression.
- [DECIDED] Camera plugin `@capacitor/camera` (8.2.6; system camera app and photo picker, no
  permission).
- [DECIDED] Photos at most 1600 px on the longer edge, JPEG 80 %. Custom icon image (ADR-0016): the
  centered square at 256 px.
- [DECIDED] The editor offers front and back only; model, database and export already allow any
  number of further (`other`) photos.

### Step 8 – Catima compatibility (F-11; ADR-0004, ADR-0007)

- Clean-room: implemented from real Catima export files only. The observed format is described in
  [formats/catima-export.md](formats/catima-export.md); tests use synthetic fixtures (the sample
  contains personal data). [DECIDED] Three samples cover groups, favorites, archived cards, CSV
  quoting, icon images and passwords. A Catima import always adds new cards (ADR-0004).
- Domain: `CatimaMapper` (both directions), documented field mapping.
- Tests: import of sample files, export → re-import, unsupported fields reported.

### Step 9 – Lock-screen tile (F-08, optional; ADR-0006)

- Native Kotlin plugin: Quick Settings tile + minimal Activity over the lock screen showing
  pre-rendered barcode images of cards marked `showOnLockScreen`, favorites first, swipe between them.
- TypeScript side: render images on change, sync to the plugin; images excluded from Auto Backup.
- [DECIDED] Details (PO 2026-11-27, ADR-0006): Kotlin; each card shows name, barcode and number as
  text; "Add tile" button in Settings using Android's prompt, adding the tile by hand also works.
  No separate spike: one PR with the full feature, tested by the PO on an emulator before merging.

### Step 10 – New features (F-14 to F-21, R-1 to R-8)

Requested by the product owner and clarified before the release step.

| #   | Feature                    | Decision                                                                                                                                                                                                                                                   |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-1 | Opt-in usage data (Sentry) | [DECIDED] ADR-0018: Sentry on sentry.io, EU region; own switch, off by default; weekly summary of counts (cards, barcode types, tags, photos, cards with balance/expiry/valid-from, used features), no card content; sent reports visible in the app.      |
| R-2 | "Buy me a coffee"          | [DEFERRED] Skipped for now (PO). Google Play's payments policy requires Play Billing for payments in the app and forbids in-app links to other payment methods, except tax-exempt donations.                                                               |
| R-3 | Opt-in crash reports       | [DECIDED] ADR-0018: same Sentry setup as R-1, separate switch, off by default; errors of the app's own code only (no native crashes, PO 2026-11-26).                                                                                                       |
| R-4 | Settings page              | [DECIDED] Theme (system, light, dark), the two switches and "Sent data" (R-1, R-3), privacy notes, source code link, licenses incl. third-party licenses, app version. Privacy policy also on a public page (GitHub Pages), as Google Play requires a URL. |
| R-5 | App logo                   | [DECIDED] Devin drafts three SVG concepts; the PO picks one; then adaptive icon (incl. monochrome layer), legacy launcher icons, 512 px Play icon and feature graphic.                                                                                     |
| R-6 | Play store text            | [DECIDED] English, factual and friendly; short (≤ 80 characters) and full description (≤ 4000 characters); drafted after R-1 to R-5 are built so it matches the app.                                                                                       |
| R-7 | User manual                | [DECIDED] ADR-0019: English, one page `docs/manual.md` on GitHub Pages; Settings links to it and opens the browser (not shown in the app). Screenshots are added by the PO later.                                                                          |
| R-8 | Contact developer          | [DECIDED] ADR-0019: Settings → Help → "Contact developer" asks: email to app-mycards@orisian.de or GitHub issues. The email has the subject "MyCards feedback" and the app and Android version filled in.                                                  |

#### Manual order and swiping between cards (F-14, F-15; ADR-0021)

- [DECIDED] (PO 2026-11-27): "Sort" button in the list toolbar shows drag handles, "Done" ends it;
  favorites and other cards are sorted separately, favorites always on top. New cards and favorite
  changes go to the end of their group. Sorting only without search or tag filter; swiping on the
  card screen follows the list as shown and stops at the first and last card. MyCards export
  stores the order and import restores it; Catima export uses it; Catima imports go to the end.
- [DECIDED] (PO 2026-11-29): swiping can be turned off in Settings, on by default.

#### Step R-A – Settings page and privacy notes (R-4)

- Settings page with theme, privacy notes, source code link, licenses and app version.
- Privacy policy text in the app and on a public page.
- [DECIDED] Details in ADR-0019: settings in `@capacitor/preferences` and not exported; version via
  `@capacitor/app`; native licenses via the AboutLibraries Gradle plugin, shown with the JavaScript
  licenses on one screen; `docs/privacy.md` on GitHub Pages; contact privacy-policy@orisian.de.
- [DECIDED] Settings in groups with headers (PO 2026-12-01): Appearance (theme picker), Card screen,
  Lock screen, Privacy, Help, About (ADR-0019).

#### Step R-B – Opt-in crash reports and usage data (R-1, R-3; ADR-0018)

- `@sentry/browser`, loaded and started only when a switch is on; Angular `ErrorHandler` reports
  errors of the app's own code; no native crash reporting.
- Consent dialogs listing the sent data, weekly usage summary, local "Sent data" log (newest 20),
  allow-list and scrubbing tests that prove no card content is sent.
- [DECIDED] DSN from the `SENTRY_DSN` build variable (GitHub secret); switches hidden without it.
  Source-map upload follows in step 11. Details in ADR-0018.

#### Step R-C – Logo and store listing (R-5, R-6)

- Logo concepts → chosen logo → all Android and Play sizes.
- [DECIDED] Store listing in the fastlane metadata layout, `fastlane/metadata/android/en-US/`:
  `title.txt` ("MyCards – Loyalty Cards"), `short_description.txt`, `full_description.txt`,
  `images/icon.png` and `images/featureGraphic.png`. The release workflow (fastlane supply, ADR-0008) uploads these files;
  F-Droid reads the same layout. Screenshots follow in step 11.
- [DECIDED] Set in the Play Console, not in these files: category Shopping, contact email
  app-mycards@orisian.de, website https://github.com/mdelta/mycards, privacy policy
  https://mdelta.github.io/mycards/privacy.

#### Step R-D – Vulnerability management (N-04; ADR-0022)

- `.github/dependabot.yml`: security updates as needed, weekly grouped version updates for npm,
  Gradle and GitHub Actions.
- Workflow `codeql.yml` (TypeScript, Kotlin/Java, workflows; PRs, `main`, daily) and workflow
  `dependencies.yml` (Gradle dependency submission; dependency review on PRs, failing on new
  high/critical vulnerabilities).
- `SECURITY.md` with private vulnerability reporting. The repository owner enables the security
  settings and makes the new checks required (ADR-0022, Consequences).

#### Step R-F – Capacitor 9 and Gradle 9 (ADR-0023)

- Replaces Dependabot PRs #24 and #25: Capacitor 9 with the official plugins in version 9, Android
  Gradle plugin 9.4.1, Gradle 9.9.3, compile and target SDK 37, the working npm and Gradle updates
  and the regenerated native license list.
- [DECIDED] Own `BrightnessPlugin.kt` instead of `@capacitor-community/screen-brightness`, which
  doesn't build with Android Gradle plugin 9; R8 stays off in release builds; Dependabot ignores
  TypeScript 6.1+ and `sql.js` newer than 1.11.0 (PO 2026-12-02).
- The PO tests on the emulator: card screen brightness, swiping, scanning, the lock-screen tile and
  the edge-to-edge layout.

#### Step R-E – User manual (R-7; ADR-0019)

- `docs/manual.md`: getting started, showing a card, organizing, card details, lock-screen tile
  (including the Android 14 unlock), backup, settings, troubleshooting.
- [DECIDED] Published with the privacy policy on GitHub Pages:
  https://mdelta.github.io/mycards/manual. Settings → About → "User manual" opens it in the browser.
- [DECIDED] Missing screenshots are hidden comments `<!-- TODO screenshot: <file> – <what it shows> -->`;
  the PO adds the files to `docs/images/manual/`.

#### Step R-G – Card editor groups (F-16; ADR-0024)

- [DECIDED] (PO 2026-12-02): groups Card (store name, card ID, barcode type, barcode value),
  Appearance, Tags, Quick access (favorite, show on lock screen), Photos, Links, More details
  (note, validity, balance). Required fields (store name, card ID) have a red asterisk and the form
  starts with a "\* Required" note. The icon picker starts with a "From the card" row (first letter,
  own image), then a divider and the built-in icons.
- Long switch labels wrap instead of being cut off, e.g. Settings → "Swipe between cards".

#### Step R-H – Favorite star and photo setting on the card screen (F-17; ADR-0024)

- [DECIDED] (PO 2026-12-02): star next to Edit, filled for favorites, switches the flag at once.
- [DECIDED] Settings → Card screen → "Front and back photos": "Don't show", "Show in card view"
  (default) or "Show via button". With the button, a "Show photos" row next to "Find shop on map"
  (only if the card has photos) opens a page with both photos; Back returns to the card.
- Photo page `/cards/:id/photos` keeps full brightness like the card screen (ADR-0021 presentation
  mode); the favorite star uses `CardService.setFavorite`, so the card moves to the end of its new
  group (ADR-0021). No data model or backup change.
- Built and tested on the emulator after step R-G.

#### Step R-I – Contact developer (R-8; ADR-0019)

- [DECIDED] (PO 2026-12-03): row "Contact developer" in Settings → Help, below "User manual", with
  the hint "Report bugs, give feedback, suggest improvements or get help". It opens a choice:
  "Send email" (mailto app-mycards@orisian.de, subject "MyCards feedback", app and Android version in
  the body, visible and deletable) or "GitHub issues". The Android version comes from the WebView
  (client hints, else the user agent), without a new library.
- The manual's Contact section keeps pointing to GitHub issues only. The privacy policy says how
  contact messages are used.

#### Step R-J – Usage data: cards with balance and dates (R-1; ADR-0018)

- [DECIDED] (PO 2026-12-06): the weekly usage summary also counts cards with a balance, cards with
  an expiry date and cards with a valid-from date (two separate date counts). Counts only, no values.
- Privacy policy lists the new counts.

#### Step R-K – Add card: scan or manual, focus on store name (F-18; ADR-0017)

- [DECIDED] (PO 2026-12-06): "+" asks "Scan barcode" / "Enter manually" / "Cancel" and is the only
  way to add a card; the toolbar scan button goes. Without a scanner (browser), "+" opens the editor
  directly. New cards open with the cursor in the store name, for scanned and typed cards alike.
- Manual: "Scan a card" and "Add a card by hand" start from "+".

#### Step R-L – Assign existing tags from a filtered list (F-19; ADR-0024)

- [DECIDED] (PO 2026-12-06): the tag row in the editor ("Add tags") opens a dialog with a name field
  and all tags as checkboxes, filtered by the typed name; an unknown name can be created there. The
  multi-select stays. Changes apply on "Done". The dialog opens with the cursor in the name field.

#### Step R-M – Tag filter with several tags (F-20; ADR-0021)

- [DECIDED] (PO 2026-12-06): Settings → "Card list" → "Tag filter": "One tag" (default, as today) or
  "Several tags", which shows only cards with all selected tags. Changing the setting clears the
  selection; no "Clear" chip.

#### Step R-N – Consistent colors (ADR-0009)

- [DECIDED] (PO 2026-12-07): the logo teal is the main color everywhere (`#0F766E`, `#14B8A6` in dark
  mode); active fields no longer turn green.
- [DECIDED] (PO 2026-12-07): group titles on all screens are teal, semi-bold and slightly smaller.

#### Step R-O – Experimental barcode types (F-21; ADR-0017)

- [DECIDED] (PO 2026-12-21): all 91 further real barcode types of `bwip-js` can be chosen, marked as
  experimental; the 13 recommended types stay first.
- [DECIDED] (PO 2026-12-21): the barcode type is chosen in a dialog like the tag picker: search,
  "None", recommended types, a line, then the experimental types with a hint.
- [DECIDED] (PO 2026-12-21): a Catima export with experimental types asks "Change to QR Code" or
  "Export without barcode type"; without such cards it asks nothing.

### Step 13 – Version 1.2 (RM-3, RM-6, RM-9, RM-14)

Planned after the 1.1 release; see [roadmap.md](roadmap.md). Each item is clarified with the PO
before it starts.

#### Step 13a – Share a single card (F-22, RM-3; ADR-0026)

- [DECIDED] (PO 2026-12-26): share button on the card screen with "Show QR code" (MyCards-only
  text, no photos) and "Send as file" (one-card MyCards file through the share sheet).
- [DECIDED] (PO 2026-12-26): a file is received through Import, a QR code through "+" → "Scan
  barcode"; same card = same card ID and barcode value; ask "Replace" or "Add copy".
- [DECIDED] (PO 2026-12-26): "Replace" keeps the receiver's favorite, archived, lock-screen tile,
  position and photos (if the share has none).
- [ ] PO: test Quick Share, e-mail and a QR code between two phones.

#### Step 13b – Rate MyCards (F-23; ADR-0019)

- [DECIDED] (PO 2026-12-28, closed-test feedback): Settings → Help → "Rate MyCards" opens the Google
  Play page; no automatic prompt and no in-app review API.

#### Step 13c – German (F-24, RM-6; ADR-0027)

- [DECIDED] (PO 2026-12-28): Settings → Appearance → "Language" (system default, English, Deutsch)
  sets Android's per-app language through a small Kotlin plugin, so the lock-screen tile follows.
- [DECIDED] (PO 2026-12-28): dates and balances follow the app language.
- [DECIDED] (PO 2026-12-28): German store description; manual, privacy policy and screenshots stay
  English. Translations come through pull requests.
- [x] Language setting, `AppLanguagePlugin`, `de.json`, German lock-screen texts, date and balance
  formats, translation completeness test, German store listing.
- [ ] PO: check the German texts in the app and the store description.

#### Step 13d – Tour for new users (F-25, RM-14; ADR-0028)

- [DECIDED] (PO 2026-12-28): tips that point at the real buttons, over a sample card that is deleted
  afterwards; "End tour" and Back end it at any point.
- [DECIDED] (PO 2026-12-28): topics "+", backup, card screen, tags, "Show on lock screen", tag
  filter; last tip with "Scan first card", "Import" and "Start".
- [DECIDED] (PO 2026-12-28): starts by itself only when there are no cards; Settings → Help → "Show
  tour" starts it again.
- [x] `TourService`, tour overlay, `data-tour` targets, sample card cleanup, Settings → Help row.
- [ ] PO: try the tour on a phone.

#### Step 13e – Zoom into card photos (F-26, RM-9; ADR-0024)

- [DECIDED] (PO 2026-12-28): tapping a photo on the card screen or the photo page opens a
  full-screen viewer; pinch and double tap zoom; swiping switches photos when not zoomed, with
  "1 of 2".
- [x] `PhotoViewerComponent` in a modal, zoom math in `photo-zoom.ts`, photo buttons on the card
  screen and the photo page.
- [ ] PO: try pinch, double tap and swipe on a phone.

### Step 11 – Release (N-01, N-03; ADR-0008, ADR-0020)

- [x] Q-14 decided (ADR-0008): fastlane supply, tag `vX.Y.Z` as trigger and version source
  (`v1.0.0` → `1.0.0` / `10000`), internal testing track only, GitHub release with signed APK, AAB
  and SBOM, Sentry source maps, the PO's personal developer account.
- [x] Release workflow (`.github/workflows/release.yml`): signing with the upload key from GitHub
  Secrets, AAB and APK build with `SENTRY_DSN`, hidden source maps uploaded to Sentry, fastlane
  supply upload of the AAB and store listing, GitHub release.
- [x] SBOM (N-03, ADR-0020): `npm run sbom` merges the CycloneDX SBOMs of the npm packages and the
  Android release libraries into one JSON; CI artifact on every build, attached to every release.
- [x] Release checklist with Play Console setup, secrets and a data safety draft (`docs/release.md`).
- [x] Required Play "What's new" text per release in
  `fastlane/metadata/android/<language>/changelogs/<version code>.txt`, checked by the release workflow
  before the build (ADR-0008); first one for 1.1.0.
- [ ] PO: upload key and GitHub secrets, Play Console app entry and first manual upload, data
  safety form, content rating, phone screenshots, then the first tag `v1.0.0`.

### Step 12 – Polish

- Accessibility review, not-found route, error handling and user feedback (toasts). Manual sorting moved to step 10. The settings page and dark mode moved to R-4.

## 3. Out of scope for now

iOS, tablets, own backend / presets download (ADR-0015 keeps the option), translations other than
English (ADR-0012), scanning from images (ADR-0017).
