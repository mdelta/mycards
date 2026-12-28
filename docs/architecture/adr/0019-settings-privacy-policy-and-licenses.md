# ADR-0019: Settings, privacy policy and licenses

- Status: accepted
- Date: 2026-11-25
- arc42 reference: 5, 8

## Context

R-4 asks for a settings page with color theme, privacy notes, source code link, licenses and app
version. Google Play requires a privacy policy at a public URL with a contact. GPL-3.0 and the
licenses of bundled libraries require showing third-party licenses, including the native Android
libraries (ML Kit, AndroidX, SQLCipher etc.), which Angular's license list doesn't cover.

## Options

- Settings storage: (a) `@capacitor/preferences`; (b) a table in the card database.
- Native licenses: (a) AboutLibraries Gradle plugin; (b) hand-maintained list; (c) Google's
  `play-services-oss-licenses` screen, which needs Kotlin.
- Public privacy policy: (a) GitHub Pages from `docs/`; (b) a link to the Markdown file on GitHub.

## Decision

- [DECIDED] **Settings in `@capacitor/preferences`** (MIT, no permissions), separate from card data.
  Settings are **not** part of MyCards or Catima exports. Android Auto Backup still includes them.
- [DECIDED] **Groups (PO 2026-12-01),** each with a header, in this order: **Appearance** (theme),
  **Card list** (tag filter, ADR-0021), **Card screen** (swipe between cards), **Lock screen** (add tile; Android only), **Privacy** (crash
  report and usage data switches and "Sent data", only in builds with a Sentry DSN; privacy policy),
  **Help** (show tour, user manual, contact developer, rate MyCards), **About** (source code, licenses, version).
- [DECIDED] **Theme:** system (default), light or dark, via Ionic's `ion-palette-dark` class;
  chosen with a picker (`ion-select`, popover) in one row.
- [DECIDED] **App version** from `@capacitor/app` (MIT, no permissions).
- [DECIDED] **Licenses on one screen:** the AboutLibraries Gradle plugin (Apache-2.0) exports the
  native libraries of the release variant to `assets/licenses/android-libraries.json`. JavaScript
  libraries come from Angular's `3rdpartylicenses.txt`, written by production builds only.
- [DECIDED] **Native license list generated on every Android build (PO 2026-12-16),** not
  committed: Gradle writes it into the app's web assets before each build, so the list always
  matches the bundled libraries, and Dependabot updates need no extra step. CI checks that the
  debug APK contains it. Browser builds (`ng serve`, browser tests) have no native libraries and
  therefore no list; the licenses page shows only the JavaScript libraries there.
- [DECIDED] **Privacy policy:** single source `docs/privacy.md`, published with GitHub Pages from
  `docs/` on `main` (only this file, see `docs/_config.yml`) and shown in the app from the same
  file. Contact: privacy-policy@orisian.de.
- [DECIDED] **User manual (R-7, PO 2026-12-01):** `docs/manual.md`, published next to the privacy
  policy on GitHub Pages (<https://mdelta.github.io/mycards/manual>). Settings → About links to it
  and opens it in the browser, so it isn't bundled with the app: the app stays small, screenshots
  are easy to add, and the manual can be updated without a release. It needs internet. Missing
  screenshots are marked with hidden `TODO screenshot` comments, files go to `docs/images/manual/`.

- [DECIDED] **Rate MyCards (F-23, PO 2026-12-28):** Settings → Help → "Rate MyCards" opens the
  app's Google Play page (<https://play.google.com/store/apps/details?id=de.orisian.apps.mycards>),
  which Android shows in the Play Store app. MyCards never asks for a rating by itself, and it
  doesn't use Google's in-app review API, which would need a native plugin and a Google library
  (ADR-0010, ADR-0022).
- [DECIDED] **Contact developer (R-8, PO 2026-12-03):** Settings → Help → "Contact developer" opens
  a choice between **Send email** and **GitHub issues** (<https://github.com/mdelta/mycards/issues>),
  so users without a GitHub account can write too. The email goes to app-mycards@orisian.de with the
  subject "MyCards feedback" and the app and Android version in the body; the user sees them and can
  delete them. The app sends nothing itself: the email app or browser does. The Android version
  comes from the WebView's client hints (`navigator.userAgentData`), else from the user agent, so no
  new library is needed.

## Consequences

- The manual describes the newest version of the app; it must be updated with every user-visible
  change.
- The in-app policy renders a small Markdown subset (headings, paragraphs, lists, links) without
  HTML, so `docs/privacy.md` must stay within that subset.
- The policy must be updated with every change to data handling, e.g. R-B (Sentry, ADR-0018).
- The repository owner enables GitHub Pages once; URL: <https://mdelta.github.io/mycards/privacy>.
