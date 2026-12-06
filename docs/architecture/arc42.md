# MyCards – Architecture Documentation (arc42)

> **Status: DRAFT for discussion.** Nothing in this document is decided unless it is marked
> **[DECIDED]**. Proposals are marked **[PROPOSAL]**, open points **[OPEN Q-n]**.
> Implementation steps must reference the section / ADR they are based on.

---

## 1. Introduction and Goals

### 1.1 Requirements Overview

Source: initial request by the product owner (2026-11-08).

| ID   | Requirement                                                                                                                                         | Priority |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| F-01 | Manage loyalty cards (create, edit, delete, list), comparable to Catima                                                                             | Must     |
| F-02 | Scan a card's barcode with the device camera – the only scan source (no import from images/screenshots)                                             | Must     |
| F-03 | Present a card's barcode quickly and readable for shop scanners                                                                                     | Must     |
| F-04 | All data is stored locally on the device only                                                                                                       | Must     |
| F-05 | Import and export of all data                                                                                                                       | Must     |
| F-06 | Homepage URL per card, plus further websites                                                                                                        | Must     |
| F-09 | Attach photos to a card (e.g. front/back)                                                                                                           | Must     |
| F-10 | Create a card manually (enter number and barcode format without scanning)                                                                           | Must     |
| F-11 | Import/export: user chooses own format or Catima-compatible format                                                                                  | Must     |
| F-12 | Card fields: tags, icon, color, all fields Catima supports, homepage URL (ADR-0016)                                                                 | Must     |
| F-13 | Support all barcode types that can be scanned (ML Kit) and rendered (ADR-0017)                                                                      | Must     |
| F-07 | Search for the card's shop near the current location and show it in Google Maps or OpenStreetMap                                                    | Must     |
| F-14 | Sort cards by hand (drag and drop); favorites always stay above the other cards (ADR-0021)                                                          | Must     |
| F-15 | Swipe left/right on the card screen to show the next/previous card in list order; can be turned off in Settings, on by default (ADR-0021)           | Must     |
| F-16 | Card editor in groups by importance; required fields and the special icon choices are marked (ADR-0024)                                             | Must     |
| F-17 | Card screen: star to make a card a favorite; setting to show front/back photos directly, via a button or not at all (ADR-0024)                      | Must     |
| F-18 | "+" is the only way to add a card and asks "Scan barcode" or "Enter manually"; a new card opens with the cursor in the store name (ADR-0017)        | Must     |
| F-19 | Card editor: "Add tags" opens a list of all tags with checkboxes, filtered by the typed name; a name no tag has yet can be created there (ADR-0024) | Must     |
| F-08 | Show barcodes of cards marked "show on lock screen" without unlocking; swipe between them, in list order (favorites first)                          | Optional |
| N-01 | Android app, distributed via Google Play Store                                                                                                      | Must     |
| N-02 | Prefer TypeScript / web technology, avoid Java/Kotlin where possible                                                                                | Should   |
| N-03 | Create one combined SBOM (CycloneDX JSON, npm and Android dependencies) for every build and release (ADR-0020)                                      | Must     |
| N-04 | Vulnerability management: daily scans of dependencies and own code, PRs show added and fixed vulnerabilities (ADR-0022)                             | Must     |

Remaining scope questions: see section 11.2.

### 1.2 Quality Goals

[DECIDED] Priority in table order (1 = highest), PO 2026-11-09.

| Priority | Quality goal          | Motivation                                                                                                                                                                                                                                       |
| -------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1        | Speed of presentation | At the checkout the card must be on screen within a few seconds                                                                                                                                                                                  |
| 2        | Privacy               | No own backend; card data leaves the device only via user export or Android Auto Backup (ADR-0014). Google ML Kit sends usage metrics without card data (ADR-0010); opt-in crash reports and usage data via Sentry, without card data (ADR-0018) |
| 3        | Data safety           | No loss of cards (app update, phone change) – via import/export                                                                                                                                                                                  |
| 4        | Maintainability       | Single developer, TypeScript-centric code base                                                                                                                                                                                                   |
| 5        | Offline capability    | Core features (show/scan card) work without network                                                                                                                                                                                              |

### 1.3 Stakeholders

| Role                      | Who | Expectations                                     |
| ------------------------- | --- | ------------------------------------------------ |
| Product owner / developer | APG | TypeScript stack, Play Store release             |
| End user                  | tbd | Fast card presentation, privacy                  |
| Google Play               | –   | Policy compliance (target API, data safety form) |
| Cashier / shop scanner    | –   | Readable barcode (brightness, size, quiet zone)  |

---

## 2. Architecture Constraints

| Constraint                                                                                                                                                                                                                                                                       | Source / status                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Platform: Android **phones** only – no iOS, no tablet-specific layouts                                                                                                                                                                                                           | [DECIDED] PO, 2026-11-08                                                |
| Minimum Android version: **Android 14 (API level 34)**                                                                                                                                                                                                                           | [DECIDED] ADR-0011                                                      |
| UI language English; texts prepared for later translation                                                                                                                                                                                                                        | [DECIDED] ADR-0012                                                      |
| Distribution: Google Play Store (AAB, Play App Signing, target-API requirement, Data-safety form, privacy policy URL)                                                                                                                                                            | Request / Google policy – current values to be verified at release time |
| Language: TypeScript; Kotlin only where unavoidable (lock-screen plugin)                                                                                                                                                                                                         | [DECIDED] ADR-0001                                                      |
| Framework: Capacitor + Angular, Ionic UI components                                                                                                                                                                                                                              | [DECIDED] ADR-0001, ADR-0002, ADR-0009                                  |
| No own backend / cloud storage of user data. Exceptions accepted by PO: Android Auto Backup to the user's Google account stays enabled; Google ML Kit usage metrics (no card data, ADR-0010); opt-in crash reports and usage data via Sentry, EU region (no card data, ADR-0018) | Request (F-04), ADR-0014                                                |
| License: GPL-3.0-or-later                                                                                                                                                                                                                                                        | [DECIDED] ADR-0007                                                      |
| Clean-room: **no code is copied from Catima** (or other card apps). Only Catima's export file format is implemented for compatibility.                                                                                                                                           | [DECIDED] ADR-0007                                                      |
| Documentation in Markdown, kept in this repository                                                                                                                                                                                                                               | [DECIDED] PO, 2026-11-08                                                |
| Releases are built and published via GitHub Actions                                                                                                                                                                                                                              | [DECIDED] ADR-0008                                                      |

---

## 3. System Scope and Context

### 3.1 Business Context

```mermaid
flowchart LR
  User((User)) -->|manages / shows cards| App[Loyalty Card App]
  App -->|barcode on screen| Scanner[Shop scanner]
  App -->|export file| Files[(File / Share target)]
  Files -->|import file| App
  App -->|open search / URL| Maps[Google Maps / OSM app or site]
  App -->|open URL| Browser[Web browser]
```

### 3.2 Technical Context

| Neighbour              | Interface                                                                                                                                                                                                                                       | Status             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Camera                 | Native camera + Google ML Kit barcode scanning                                                                                                                                                                                                  | [DECIDED] ADR-0010 |
| Local storage          | SQLite + photo files in app sandbox                                                                                                                                                                                                             | [DECIDED] ADR-0003 |
| File system            | System file picker for import, share sheet for export                                                                                                                                                                                           | [DECIDED] ADR-0004 |
| Google backup          | Android Auto Backup of app data to the user's Google account                                                                                                                                                                                    | [DECIDED] ADR-0014 |
| Map apps               | `geo:` URI via `@capacitor/app-launcher`, user's map app (Google Maps, OsmAnd, …)                                                                                                                                                               | [DECIDED] ADR-0005 |
| Location service       | Not used by the app (map app determines location)                                                                                                                                                                                               | [DECIDED] ADR-0005 |
| Lock screen            | Quick-Settings tile → native Activity shown over the lock screen                                                                                                                                                                                | [DECIDED] ADR-0006 |
| Google Play            | Play Developer API, used by GitHub Actions for uploads                                                                                                                                                                                          | [DECIDED] ADR-0008 |
| Internet               | Permission kept; used by ML Kit metrics and opt-in Sentry reports. Possible future: download card presets from a backend (idea only)                                                                                                            | [DECIDED] ADR-0015 |
| Sentry (sentry.io, EU) | Opt-in crash reports (app code only, no native crashes) and weekly usage counts, two separate switches, off by default; `@sentry/browser`; DSN from build secret `SENTRY_DSN`, switches hidden without it; every report shown under "Sent data" | [DECIDED] ADR-0018 |

---

## 4. Solution Strategy

### 4.1 App technology – options

**[DECIDED] Option A – Capacitor, with Angular as UI framework** (ADR-0001, ADR-0002). Table kept for reference.

| Option                                         | Description                                   | TypeScript share                                                                   | Barcode scan                                  | Lock-screen (F-08)                              | Play Store                                                                    | Remarks                                                                                         |
| ---------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **A. Capacitor** (+ React/Vue/Svelte/Angular)  | Web app in an Android WebView, native plugins | ~100 % app code; small Kotlin plugin only for special features                     | Community plugins (ML Kit based)              | Requires a small custom native plugin           | Native AAB via Gradle                                                         | Closest to "TypeScript web application"; also runs in browser for dev                           |
| **B. React Native / Expo**                     | TS code, native UI components                 | ~100 % app code; native modules via Expo Modules API (Kotlin) for special features | `expo-camera` has built-in barcode scanning   | Requires a custom native module / config plugin | AAB via EAS Build or local Gradle                                             | Native look & performance; React only; not a "web app"                                          |
| **C. PWA + Trusted Web Activity** (Bubblewrap) | Installable web app wrapped for Play          | 100 %                                                                              | Web `BarcodeDetector` / JS decoder (zxing-js) | **Not possible**                                | Possible, but requires hosting the PWA on an own domain (Digital Asset Links) | Data in browser storage (IndexedDB) – can be wiped with browser data; weakest fit for F-04/F-08 |
| D. NativeScript                                | TS with direct access to Android APIs         | 100 % (native APIs called from TS)                                                 | Plugins                                       | Possible from TS                                | AAB                                                                           | Smaller community/ecosystem                                                                     |
| E. Tauri 2 (mobile)                            | Web UI + Rust core                            | UI only                                                                            | Official barcode plugin                       | Native code (Kotlin/Rust)                       | AAB                                                                           | Adds Rust instead of Kotlin                                                                     |

Note: F-08 (lock screen) needs a small amount of Kotlin in every option – there is no
pure-TypeScript way on Android to render on/over the lock screen.

### 4.2 Other strategy decisions (to be discussed)

| Topic               | Options                                                                                                                               | Proposal                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| UI framework        | Angular with Ionic Framework components first                                                                                         | [DECIDED] ADR-0002, ADR-0009                                                                         |
| Barcode scanning    | Google ML Kit                                                                                                                         | [DECIDED] ADR-0010                                                                                   |
| Persistence         | SQLite plugin · key-value (Preferences) · JSON file in app sandbox                                                                    | [DECIDED] SQLite for card data, photos as files in the app sandbox referenced from SQLite (ADR-0003) |
| Barcode rendering   | `bwip-js` (many formats incl. Aztec, PDF417, DataMatrix) · `zxing`                                                                    | [DECIDED] `bwip-js`, renders offline (ADR-0017)                                                      |
| Export format       | User chooses: own format (ZIP, optional password) or Catima format; import replaces (own format) or adds new cards (Catima), no merge | [DECIDED] ADR-0004                                                                                   |
| Nearby shop search  | Open external map app with search query – no location permission, no API key                                                          | [DECIDED] ADR-0005                                                                                   |
| Lock-screen display | Quick-Settings tile → separate native Activity with pre-rendered barcode images, marked cards only, swipe, favorites first            | [DECIDED] ADR-0006                                                                                   |
| Build & release     | GitHub Actions building signed AAB + upload to Google Play                                                                            | [DECIDED] ADR-0008. Tooling open [OPEN Q-14]                                                         |

---

## 5. Building Block View

_Draft, depends on section 4 decisions._

```mermaid
flowchart TB
  subgraph UI[UI layer - TypeScript]
    CardList[Card list / search / sorting]
    CardDetail[Card detail / barcode view]
    CardEdit[Card editor]
    Scan[Scan action - Google scanner UI]
    Settings[Settings / import-export]
  end
  subgraph Domain[Domain layer - TypeScript, framework independent]
    CardService
    ImportExport[Import/Export service]
    ShopLocator[Shop search / links]
    Launcher[ExternalLauncher port]
    BarcodeRenderer[BarcodeRenderer port]
    PresentationMode[PresentationMode port]
    Scanner[BarcodeScanner port]
  end
  subgraph Infra[Platform adapters]
    Repo[Card repository - storage]
    CameraScan[ML Kit scanner adapter]
    Bwip[bwip-js barcode renderer]
    Screen[Brightness / keep-awake adapter]
    FileAdapter[File / share adapter]
    MapAdapter[Map / URL launcher - app-launcher]
    LockScreen[Lock-screen adapter - native]
  end
  UI --> Domain --> Infra
```

[DECIDED] Domain logic is plain TypeScript with adapter interfaces, so it is unit-testable without a
device and independent of the chosen framework.

### 5.1 Domain model (draft, see ADR-0016)

| Entity  | Attributes                                                                                                                                                                                                                                                                                                                                                 |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Card    | id, store name, card ID (number shown to humans), barcode value (if different from card ID), barcode type, note, valid from, expiry date, balance + balance type/currency, color, icon, favorite, archived, showOnLockScreen, sort position within its group (ADR-0021), homepage URL, shop search term (default = store name), created/updated, last used |
| Tag     | id, name (n:m with Card; corresponds to Catima groups)                                                                                                                                                                                                                                                                                                     |
| Website | id, cardId, label, URL (further links besides the homepage)                                                                                                                                                                                                                                                                                                |
| Photo   | id, cardId, role (front/back/icon/other), position; file `photos/<id>.jpg` (ADR-0003)                                                                                                                                                                                                                                                                      |

The exact Catima field list is verified against real Catima export files before implementation
(ADR-0016).

### 5.2 Source code structure

The layers above map to folders under `src/app/`:

| Folder             | Layer             | Content                                                                                                                                    |
| ------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `domain/model/`    | Domain            | Entities and value types (ADR-0016, ADR-0017)                                                                                              |
| `domain/ports/`    | Domain            | Adapter interfaces, e.g. `CardRepository` (ADR-0003)                                                                                       |
| `domain/services/` | Domain            | Framework-independent logic, e.g. card ordering                                                                                            |
| `infrastructure/`  | Platform adapters | Implementations of the ports (SQLite, scanner, files, maps); `providers.ts` is the composition root that wires domain services to adapters |
| `ui/pages/`        | UI                | Ionic pages (ADR-0009)                                                                                                                     |
| `i18n/`            | UI                | Transloco loader; translations in `src/assets/i18n/` (ADR-0012)                                                                            |

Test helpers shared by unit tests (data builders, in-memory port fakes) live in `src/testing/`.
SQLite adapters are tested against real SQL with an in-memory `sql.js` database
(`src/testing/sql-js-database.ts`).

Persistence (ADR-0003): the schema is versioned in `infrastructure/sqlite/migrations.ts`
(table `schema_migration`); released migrations are never edited, only appended. In the browser
(dev server, e2e) the Capacitor SQLite plugin uses `jeep-sqlite`, which stores the database in
IndexedDB and loads `assets/sql-wasm.wasm` from the `sql.js` package. `sql.js` is pinned to the
version bundled by `jeep-sqlite` (1.11.0), because the WebAssembly file must match it.

ESLint enforces that `domain/` imports neither Angular, Ionic, Capacitor or Transloco nor the
`ui/` or `infrastructure/` folders. The native Android project lives in `android/`
(Capacitor 9, Android Gradle plugin 9, Gradle 9, minSdk 34, compile and target SDK 37; ADR-0011,
ADR-0023). Besides the lock-screen tile it contains one more small native plugin of our own,
`BrightnessPlugin.kt`, which sets the window brightness while a card is shown (ADR-0017).
Dependabot ignores TypeScript 6.1+ and newer `sql.js` versions until Angular and `jeep-sqlite`
support them (ADR-0023).

---

## 6. Runtime View

_To be detailed after decisions._ Planned scenarios:

1. Add card by scanning – see 6.2
2. Show card at checkout – see 6.1
3. Export all data → share sheet (format: [formats/mycards-backup.md](../formats/mycards-backup.md))
4. Import data: overwrite cards by id, or clean import (ADR-0004)
5. Find nearby shop → open map
6. Show card on lock screen (optional)

### 6.1 Show card at checkout

```mermaid
sequenceDiagram
  actor User
  participant List as Card list
  participant Detail as Card detail page
  participant Svc as CardService
  participant PM as PresentationMode
  participant R as BarcodeRenderer
  User->>List: tap card
  List->>Detail: navigate /cards/:id
  Detail->>PM: enter() (max brightness, keep screen on)
  Detail->>Svc: get(id)
  Detail->>R: toSvg(type, value)
  Detail-->>User: barcode + card ID
  Detail->>Svc: markUsed(id) (lastUsedAt, in background)
  User->>Detail: leave
  Detail->>PM: exit() (user brightness, allow sleep)
```

Editing is a separate action on the detail page (`/cards/:id/edit`). A card without barcode type
shows only the card ID; a stored value that cannot be encoded shows a hint instead of a barcode.

---

### 6.2 Add card by scanning

```mermaid
sequenceDiagram
  actor User
  participant List as Card list
  participant S as BarcodeScanner (ML Kit)
  participant GMS as Google scanner UI (Play services)
  participant Edit as Card editor
  User->>List: tap + → "Scan barcode"
  List->>S: scan()
  alt scanner module missing
    S->>GMS: start module download
    S-->>List: ScannerNotReadyError → "try again" message
  else module available
    S->>GMS: scan (all ADR-0017 formats)
    GMS-->>S: barcode / cancel
    S-->>List: { type, value } / undefined
    List->>Edit: /cards/new?scannedType&scannedValue
    Edit->>User: form pre-filled with barcode type and card ID, cursor in store name
  end
```

The scanner UI runs in Google Play services, so the app needs no camera permission (ADR-0010).
Where no scanner is available (browser), "+" opens the empty editor directly; manual entry (F-10)
is always available (F-18).

---

## 7. Deployment View

_Draft._

- [DECIDED] Application ID: `de.orisian.apps.mycards` (cannot change after the first Play upload).
- Artifact: Android App Bundle (AAB), signed with an upload key; Play App Signing.
- Channels: internal testing → closed testing → production. (Google requires closed testing with a
  minimum number of testers for new personal developer accounts before production – verify current
  rules.)
- Source hosting: GitHub repository `mycards`.
- CI/CD: GitHub Actions – build, test, sign (upload key from GitHub Secrets), upload AAB to a Play
  track (ADR-0008). Every build also creates a CycloneDX SBOM as artifact; releases attach it to
  the GitHub release (N-03, ADR-0020). Dependabot, CodeQL and dependency review find known
  vulnerabilities daily and on every PR (N-04, ADR-0022). Note: the very first upload of a new app is usually done manually in the Play
  Console – verify when the developer account exists.

---

## 8. Cross-cutting Concepts (to be filled)

- Privacy & permissions: no camera permission (Google scanner UI, ADR-0010); no location permission (ADR-0005); internet kept (ADR-0015); no app lock and no biometric permissions (ADR-0013); Google ML Kit usage metrics disclosed in privacy policy / Data-safety form (ADR-0010); opt-in Sentry crash reports and usage data, each sent report visible in the app (ADR-0018); privacy policy in `docs/privacy.md`, shown in the app and on GitHub Pages (ADR-0019)
- User manual: `docs/manual.md` on GitHub Pages, linked from Settings and opened in the browser (R-7, ADR-0019)
- Contact: Settings → Help → "Contact developer" offers an email to app-mycards@orisian.de (subject, app and Android version filled in) or GitHub issues (R-8, ADR-0019)
- Data model versioning & migrations, export format versioning
- Error handling, logging (no remote telemetry?)
- Internationalization: English only at first, all UI texts externalized for later translation (ADR-0012)
- Accessibility, dark mode
- Testing strategy and development practices (TDD, SOLID, ≥ 80 % unit line coverage as soft goal): see [implementation plan](../implementation-plan.md) §1
- Security: vulnerability management with Dependabot alerts (npm and submitted Gradle dependencies), CodeQL, dependency review on PRs and secret scanning; reports via `SECURITY.md` (ADR-0022)
- Android Auto Backup enabled (ADR-0014); regenerable files (lock-screen folder `files/lockscreen/`, ADR-0006) excluded

---

## 9. Architecture Decisions

Decisions are recorded as ADRs in [`adr/`](adr/) (template: [`0000-template.md`](adr/0000-template.md)).

| ADR                                                            | Topic                                                         | Status                  |
| -------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------- |
| [0001](adr/0001-app-technology-capacitor.md)                   | App technology: Capacitor                                     | accepted                |
| [0002](adr/0002-ui-framework-angular.md)                       | UI framework: Angular                                         | accepted                |
| [0003](adr/0003-persistence.md)                                | Persistence: SQLite + photo files                             | accepted                |
| [0004](adr/0004-import-export-format.md)                       | Import/export: own ZIP format or Catima format                | accepted                |
| [0005](adr/0005-shop-search-external-map-app.md)               | Shop search via external map app                              | accepted                |
| [0006](adr/0006-lock-screen-quick-settings-tile.md)            | Lock screen via Quick-Settings tile + native Activity         | accepted                |
| [0007](adr/0007-license-and-clean-room.md)                     | License GPL v3, no code reuse from Catima                     | accepted                |
| [0008](adr/0008-release-via-github-actions.md)                 | Releases via GitHub Actions                                   | accepted (tooling open) |
| [0009](adr/0009-ui-components-ionic.md)                        | UI components: Ionic Framework                                | accepted                |
| [0010](adr/0010-barcode-scanning-ml-kit.md)                    | Barcode scanning: Google ML Kit                               | accepted                |
| [0011](adr/0011-minimum-android-14.md)                         | Minimum Android 14 (API 34)                                   | accepted                |
| [0012](adr/0012-language-english-i18n-ready.md)                | English UI, prepared for translation                          | accepted                |
| [0013](adr/0013-no-app-lock.md)                                | No app lock (PIN/biometric)                                   | accepted                |
| [0014](adr/0014-android-auto-backup-enabled.md)                | Android Auto Backup enabled                                   | accepted                |
| [0015](adr/0015-keep-internet-permission.md)                   | Keep INTERNET permission                                      | accepted                |
| [0016](adr/0016-card-data-model.md)                            | Card data model (Catima fields + tags, icon, color, homepage) | accepted                |
| [0017](adr/0017-barcode-types-and-input.md)                    | All barcode types; camera-only scanning                       | accepted                |
| [0018](adr/0018-opt-in-crash-reports-and-usage-data.md)        | Opt-in crash reports and usage data via Sentry                | accepted                |
| [0019](adr/0019-settings-privacy-policy-and-licenses.md)       | Settings, privacy policy and licenses                         | accepted                |
| [0020](adr/0020-sbom-cyclonedx.md)                             | SBOM in CycloneDX format                                      | accepted                |
| [0021](adr/0021-manual-card-order-and-swipe.md)                | Manual card order and swiping between cards                   | accepted                |
| [0022](adr/0022-vulnerability-management.md)                   | Vulnerability management with GitHub's security features      | accepted                |
| [0023](adr/0023-capacitor-9-and-gradle-9.md)                   | Capacitor 9, Android Gradle plugin 9 and Gradle 9             | accepted                |
| [0024](adr/0024-card-editor-groups-and-card-screen-options.md) | Card editor groups and card screen options                    | accepted                |

---

## 10. Quality Requirements

Scenarios derived from the prioritized quality goals in section 1.2.

| ID   | Quality goal                      | Scenario                                                                             | Measure                                                                                                                                                                              |
| ---- | --------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| QS-1 | 1 – Speed of barcode presentation | The user cold-starts the app and taps a card in the list (favorites are at the top). | Barcode readable on screen, at maximum brightness, ≤ 2 s after tapping the launcher icon on a mid-range device (Android 14). Rendering is local (`bwip-js`), with no network access. |

---

## 11. Risks, Technical Debt and Open Questions

### 11.1 Risks

| Risk                                                                                                                                                      | Mitigation                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auto Backup has a per-app size quota (documented by Google as 25 MB); many photos may exceed it and the backup then stops                                 | Photos shrunk to ≤ 1600 px, JPEG 80 % (ADR-0003); exclude regenerable files; manual export remains the primary backup                                                                                                   |
| ML Kit depends on Google libraries/Play services – app not suitable for F-Droid / de-Googled devices                                                      | Accepted (ADR-0010)                                                                                                                                                                                                     |
| ML Kit sends usage metrics (device info, app version, per-installation ID, events, errors – no images or barcode values) to Google; no documented opt-out | Accepted and disclosed in privacy policy and Data-safety form (ADR-0010)                                                                                                                                                |
| Lock-screen feature needs native Kotlin and may behave differently across vendors / Android versions                                                      | Keep it optional, isolate in a small Kotlin component (ADR-0006); test on an emulator and on real devices before the release; accepted: the tested Android 14 image asks to unlock first, Android 17 doesn't (ADR-0006) |
| Lock-screen screen could expose more than intended (e.g. whole app reachable without unlock)                                                              | Separate minimal Activity that only shows barcodes (ADR-0006)                                                                                                                                                           |
| Catima format changes or is under-specified                                                                                                               | Version detection, tests with real Catima exports, compatibility mode documented separately                                                                                                                             |
| Opt-in Sentry reports could accidentally contain card data (e.g. in an error message or breadcrumb)                                                       | Allow-list of sent fields, `beforeSend` scrubbing, no default PII, tests; user can review every sent report (ADR-0018)                                                                                                  |
| Accidental GPL/copyright issues from copying Catima code                                                                                                  | Clean-room rule (ADR-0007), PR review                                                                                                                                                                                   |
| ML Kit barcode scanning depends on Google Play services; the scanner module may need a download on first use                                              | Decided: Play-services scanner UI, no bundled model (ADR-0010); "try again" message while downloading; manual entry as fallback                                                                                         |
| Data loss on uninstall (local only)                                                                                                                       | Prominent export, reminders?                                                                                                                                                                                            |
| A dependency gets a known vulnerability after release                                                                                                     | Daily Dependabot and CodeQL scans, Dependabot security update PRs, new release (ADR-0022)                                                                                                                               |
| Play policy changes (target API level yearly)                                                                                                             | CI keeps SDK versions up to date                                                                                                                                                                                        |

### 11.2 Open Questions

Answered questions are removed and recorded as ADRs.

| ID   | Question                                                                                                                                                                                                                                      |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q-14 | Release tooling: Gradle Play Publisher, fastlane supply, or a GitHub Action (the store listing is in the fastlane metadata layout, step R-C); which tracks get automatic uploads (internal only / production)? Release trigger (tag, manual)? |

---

## 12. Glossary

| Term | Definition                                                           |
| ---- | -------------------------------------------------------------------- |
| Card | A loyalty / membership / customer card represented by a barcode      |
| AAB  | Android App Bundle – Play Store upload format                        |
| TWA  | Trusted Web Activity – Chrome-based wrapper to publish a PWA on Play |
| ADR  | Architecture Decision Record                                         |
