# Roadmap

Ideas for releases after 1.0. An idea gets a version number only after it has been clarified with
the product owner and recorded in [arc42](architecture/arc42.md), an ADR and the
[implementation plan](implementation-plan.md).

| ID   | Feature                                   | Version     |
| ---- | ----------------------------------------- | ----------- |
| RM-1 | Show the right card at a shop's location  | Not planned |
| RM-2 | Archive cards                             | Not planned |
| RM-3 | Quick share a single card                 | Not planned |
| RM-4 | Card templates from a backend             | Not planned |
| RM-5 | Home-screen widget                        | Not planned |
| RM-6 | More languages, German first              | Not planned |
| RM-7 | Smaller, optimized app (R8, ML Kit model) | Not planned |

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

**Affected decisions:** MyCards has no backend of its own (arc42 section 2), so sharing has to work directly
between the devices or through another app.

**Open questions:**

- How the card is sent: a QR code that the other phone scans with MyCards, a file (for example a
  one-card MyCards backup) sent through the share sheet, or a link.
- Whether the receiving device needs MyCards, or Catima and other apps should be able to read it.
- Which fields are included: photos, tags, notes and balance, or only store name and barcode.
- What happens when the receiver already has the card: add a copy, update it, or ask.
- Whether a shared card needs a password, like the encrypted backup.

## RM-4: Card templates from a backend

**Idea:** MyCards downloads card templates from a backend, for example store name, logo, color,
barcode type and homepage of known shops. Adding a card then takes a few taps. Under advanced
settings, the user can enter the address of their own backend server instead of the default one.

**Affected decisions:** MyCards has no backend of its own (arc42 sections 1 and 2). ADR-0015 kept the
internet permission with this idea in mind. A backend changes the privacy policy and the Play data
safety form, and needs an ADR for the server, its API and its hosting.

**Open questions:**

- Who runs the default backend and who maintains the templates, or whether there is no default and
  only an own server.
- Which data a template contains, and who may use shop logos (trademarks).
- When templates are downloaded: all at once and kept on the phone, or searched online when adding
  a card. Whether MyCards still works fully offline.
- What the server learns about the user (IP address, searched shop names) and whether the feature is
  off by default.
- Whether card data is ever sent to the server. Today no card data leaves the phone except through
  export and Android Auto Backup.
- API format of the server, so own servers can be built, and how MyCards checks that a server is
  trustworthy (HTTPS only).
- Whether the backend is part of this repository or a separate project, and its license.

## RM-5: Home-screen widget

**Idea:** a widget on the Android home screen shows either one card or a list of the cards with a
chosen tag. Tapping a card shows its barcode without searching for it in the app.

**Affected decisions:** Android widgets can't be built in TypeScript. Like the Quick Settings tile
(ADR-0006), a widget needs native Kotlin code that reads data the app prepares, for example the
barcode images and card list the app already writes for the tile.

**Open questions:**

- What the widget shows: the barcode itself, so it can be scanned from the home screen, or only the
  store name and icon, with a tap opening the card in MyCards.
- Which cards the list shows: one tag, or several tags with the tag filter setting (F-20). Whether
  archived cards (RM-2) are left out.
- Sizes: whether the widget can be resized, and how many cards a list shows before it scrolls.
- Whether a tap opens the card in the app or a small barcode screen like the tile's.
- How fast the widget updates after a card changes.
- Whether the widget respects "show on lock screen", since home screens are visible to anyone
  holding the unlocked phone.

## RM-6: More languages, German first

**Idea:** MyCards is available in German as well as English, and further languages can be added
later.

**Already there:** the app is English only, but all texts are in `src/assets/i18n/en.json` and are
loaded with Transloco (ADR-0012). A new language is mostly a new translation file. This feature
replaces the "English only" part of ADR-0012.

**Open questions:**

- How the language is chosen: from the phone's language, with Android's per-app language setting,
  or also with a setting in MyCards.
- What else is translated: the user manual, the privacy policy, the store listing and screenshots,
  and the texts of the lock-screen tile, which are in Kotlin.
- Who translates and checks new languages: the product owner for German, and whether others can
  contribute, for example through a translation platform like Weblate.
- What a language shows for texts that aren't translated yet: English, or the language is only
  released when complete.
- Whether dates, numbers and balances follow the language or the phone's region settings.

## RM-7: Smaller, optimized app (R8, ML Kit model)

**Idea:** clear Google Play Console's warnings about the app bundle and make the app smaller and
faster to start.

**Background:** Play Console shows three warnings for the 1.0 bundle:

- "No deobfuscation file": the code isn't obfuscated, because R8 is off (ADR-0023). Nothing to
  upload until R8 is turned on.
- "Native code without debug symbols": the native libraries come from plugins (SQLCipher, the ML Kit
  barcode model, CameraX) and are already stripped. No symbols can be produced, so this warning
  stays.
- "DEX code optimization: Low": about 18.7 MB of code is packaged without R8 optimization.

**Possible changes:**

- Turn on R8 (`minifyEnabled` and `shrinkResources`). AGP then puts the mapping file into the
  bundle, and fastlane uploads it with it. This replaces the "R8 off" part of ADR-0023.
- Replace the bundled ML Kit model (`com.google.mlkit:barcode-scanning`, about 5 MB per device)
  with Google's unbundled variant `play-services-mlkit-barcode-scanning`. Only the plugin's
  camera-preview mode uses this model. MyCards uses the Google scanner from Play services.

**Open questions:**

- Which keep rules the Capacitor plugins need. They are called through reflection, so R8 can break
  features in release builds only. A release APK needs a full test on a device: scanning,
  import/export, the tile, file picker, photos and Sentry reports.
- Whether R8 is also used in CI's debug builds or only in release builds.
- Whether the unbundled model changes anything for devices without Google Play services.
