# ADR-0027: Languages: English and German

- Status: accepted
- Date: 2026-12-28
- Supersedes: ADR-0012
- arc42 reference: 1.1 (F-24), 2, 8

## Context

Roadmap item RM-6 (version 1.2). ADR-0012 kept the UI English only, with every text in
`src/assets/i18n/en.json` and loaded with Transloco, so that languages could be added later.
German is the first new language. The lock-screen tile has four texts of its own in Android's
`strings.xml`. Dates and balances were shown unformatted (`2026-12-31`, `12.5`).

## Decision

- [DECIDED] (PO 2026-12-28) **Languages:** English and German. Each language is one file,
  `src/assets/i18n/<code>.json`, and `values-<code>/strings.xml` for the lock-screen tile.
- [DECIDED] (PO 2026-12-28) **Choice:** Settings → Appearance → "Language": "System default",
  "English" or "Deutsch". Language names are always shown in their own language. "System default"
  uses the first phone language MyCards has, otherwise English.
- [DECIDED] (PO 2026-12-28) **Android's per-app language:** on the phone, the setting is Android's
  per-app language (`LocaleManager`, Android 13+), set by a small Kotlin plugin
  (`AppLanguagePlugin`). The lock-screen tile and its screen therefore use the same language, and
  the setting can also be changed in Android's app settings. `res/xml/locales_config.xml` lists the
  languages. MyCards reads the language again when it returns to the foreground. In the browser
  build the choice is kept with the other settings, and "System default" uses the browser language.
- [DECIDED] (PO 2026-12-28) **Formats:** dates and balances follow the app language, not the phone's
  region settings: `31.12.2026` and `12,50` in German, `12/31/2026` and `12.50` in English. A balance
  whose unit is a currency code (e.g. EUR) gets that currency's decimal places.
- [DECIDED] (PO 2026-12-28) **Store listing:** German short and full description in
  `fastlane/metadata/android/de-DE/`. Every release needs the "What's new" text in every listing
  language (ADR-0008). Screenshots stay English.
- [DECIDED] (PO 2026-12-28) **Not translated:** the user manual, the privacy policy and the store
  screenshots stay English. Card data, tag names, backup and Catima files, crash reports and usage
  data don't depend on the language.
- [DECIDED] (PO 2026-12-28) **Translations:** written and checked through pull requests on GitHub.
  A translation platform such as Weblate may follow if contributors ask for one.
- **Completeness:** a unit test fails if a language file lacks a key of `en.json`, has extra keys,
  or uses other `{{ placeholders }}`. English stays Transloco's fallback in case a text is missing
  anyway.

## Consequences

- A new language needs a translation file, a `values-<code>/strings.xml`, an entry in
  `UI_LANGUAGES`, `locales_config.xml` and the Language setting, and a store listing with its own
  "What's new" texts.
- Every new or changed text needs a German version in the same pull request.
- The Kotlin plugin adds a little native code (ADR-0001), like the brightness plugin.
- The app bundle has no language splits (`bundle.language.enableSplit = false`), so a language
  chosen in MyCards is always installed, also offline. The download gets slightly bigger, because
  it contains the translations of all Android libraries.
