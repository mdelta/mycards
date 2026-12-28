# Roadmap

Ideas for releases after 1.0. The product owner sets the target version of an idea. Before work on
it starts, its open questions are clarified with the product owner and recorded in
[arc42](architecture/arc42.md), an ADR and the [implementation plan](implementation-plan.md).

| ID    | Feature                                   | Version     |
| ----- | ----------------------------------------- | ----------- |
| RM-1  | Show the right card at a shop's location  | Not planned |
| RM-2  | Archive cards                             | 1.3         |
| RM-3  | Quick share a single card                 | 1.2         |
| RM-4  | Card templates from a backend             | Not planned |
| RM-5  | Home-screen widget                        | Not planned |
| RM-6  | More languages, German first              | 1.2         |
| RM-7  | Smaller, optimized app (R8, ML Kit model) | Not planned |
| RM-8  | Select several cards at once              | Not planned |
| RM-9  | Zoom into card photos                     | 1.2         |
| RM-10 | App shortcuts to cards                    | 1.3         |
| RM-11 | Automatic backup to a folder              | Not planned |
| RM-12 | Import Apple Wallet passes (.pkpass)      | Not planned |
| RM-13 | Read a barcode from an image or PDF       | Not planned |
| RM-14 | Walkthrough for new users                 | Not planned |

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

## RM-8: Select several cards at once

**Idea:** in the card list, the user selects several cards (for example with a long press) and
deletes, tags or archives (RM-2) them in one step. This is useful after an import or for cleaning
up.

**Open questions:**

- How selection starts: long press, or a "Select" entry in the menu. Long press is free today,
  because sorting uses drag handles in a separate sort mode.
- Which actions: delete, add or remove tags, archive, favorite, export only the selected cards
  (which would also cover part of RM-3).
- How deleting several cards is confirmed, and whether it can be undone.

## RM-9: Zoom into card photos

**Idea:** tapping a front or back photo opens it full screen, where it can be zoomed and moved, for
example to read the small print on the back of a card.

**Open questions:**

- Whether zoom works on the card screen, on the photo page ("Show via button", ADR-0024) or both.
- Whether swiping switches between front and back photo in the zoomed view.
- Pinch zoom only, or also a double tap.

## RM-10: App shortcuts to cards

**Idea:** a long press on the MyCards icon shows some cards to open directly, and a single card can
be pinned to the home screen as its own icon. This is cheaper than a widget (RM-5).

**Affected decisions:** Android app shortcuts need native code or a Capacitor plugin, and the app
has to open the card screen when started from a shortcut.

**Open questions:**

- Which cards the long press shows (Android allows about four): favorites, the most used cards, or
  cards chosen by the user.
- Whether pinned shortcuts use the card's icon and color.
- What happens to a pinned shortcut when its card is deleted or archived.
- Whether the shortcut opens the card in the app or the barcode screen of the lock-screen tile
  (ADR-0006).

## RM-11: Automatic backup to a folder

**Idea:** MyCards saves a backup regularly, for example weekly, into a folder the user has chosen
once. If the folder is synced by another app (for example Nextcloud or a cloud drive app), the
backup leaves the phone without MyCards having a server.

**Affected decisions:** today, export always goes through the share sheet, and there is no "Save
as" dialog (ADR-0004). Writing into a chosen folder needs Android's folder access, which may need
Kotlin or another plugin.

**Open questions:**

- When the backup runs: only when the app is opened and the last backup is old enough, or in the
  background (needs Android's background jobs and Kotlin).
- How many old backups are kept in the folder.
- Whether automatic backups have a password. The password would then have to be stored on the
  phone.
- Format: MyCards backup only, or also Catima.
- How the user notices that backups stopped working, for example because the folder was deleted.

## RM-12: Import Apple Wallet passes (.pkpass)

**Idea:** shops, cinemas and airlines often send passes for Apple Wallet. MyCards imports such a
`.pkpass` file as a card: name, barcode, colors, logo and expiry date. Catima supports this too.

**Affected decisions:** a new import format next to the MyCards and Catima formats (ADR-0004), and a
new format specification under `docs/formats/`.

**Open questions:**

- How the file reaches MyCards: through the import screen, by opening it from an email or a files
  app, or both. Opening files from other apps needs an entry in the Android manifest.
- Which pass fields are taken over, for example logo as icon, colors, expiry date, other fields as
  note. Passes with several barcodes.
- Whether passes that change (for example tickets updated by the issuer) are kept up to date. That
  would need internet access to the issuer and changes the privacy policy.
- Whether `.pkpasses` files (several passes in one file) are supported.

## RM-13: Read a barcode from an image or PDF

**Idea:** the user adds a card from a screenshot, a photo in the gallery or a PDF, for example a
ticket or voucher sent by email.

**Affected decisions:** ADR-0017 and F-02 say the camera is the only scan source. This feature
changes that decision. The ML Kit plugin can read barcodes from images, but uses ML Kit's own
barcode model for it, which RM-7 wants to make smaller.

**Open questions:**

- Sources: gallery image, any image file, PDF, or sharing an image to MyCards from another app.
- What happens when an image contains several barcodes: choose one, or create several cards.
- Whether the image itself is saved as the card's front photo.
- PDF support needs a PDF renderer, which adds code and possibly native libraries.

## RM-14: Walkthrough for new users

**Idea:** a short introduction when MyCards starts for the first time, suggested by the closed-test
feedback for 1.1. Today the empty card list only explains "+".

**Affected decisions:** Settings → Help (ADR-0019), the manual, and possibly a new setting to
remember that the walkthrough was shown (ADR-0014).

**Open questions:**

- Form: a few intro screens before the card list, or tips that point at buttons in the app.
- Content: for example adding a card, showing it at the checkout, tags, the lock-screen tile and
  backups.
- Whether it can be skipped and where it can be shown again, for example Settings → Help.
- Whether existing users see it after an update, or only new installs.
