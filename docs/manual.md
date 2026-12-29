# MyCards user manual

MyCards keeps your loyalty and membership cards on your phone. This manual explains how to add,
show and organize cards, how to use the lock-screen tile and how to back up your cards.

<!--
Screenshots: each "TODO screenshot" comment names a file in docs/images/manual/ and what it shows.
Replace the comment with ![Short description](images/manual/<file name>) once the file is added.
-->

## Contents

- [Getting started](#getting-started)
- [Showing a card](#showing-a-card)
- [Organizing your cards](#organizing-your-cards)
- [Card details](#card-details)
- [Share a card](#share-a-card)
- [Lock-screen tile](#lock-screen-tile)
- [Backup: export and import](#backup-export-and-import)
- [Settings](#settings)
- [Troubleshooting](#troubleshooting)

## Getting started

MyCards needs Android 14 or newer. There is no account to create: your cards are stored on your
phone only.

### Tour

On the first start, MyCards shows a short tour. It adds a sample card and points at the buttons
you need: adding a card, backups, showing a card at the checkout, tags, the lock-screen tile and
the tag filter. Tap **Next** to go on. Tap **End tour** or Android's Back button to stop at any
time. The sample card is deleted when the tour ends.

The last tip offers **Scan first card**, **Import** (for example from Catima or a MyCards backup)
and **Start**. To see the tour again, choose Settings → Help → **Show tour**.

<!-- TODO screenshot: home-empty.png – Home screen without cards: "No cards yet" message, the export/import and settings buttons in the toolbar and the + button at the bottom right -->

### Scan a card

1. On the home screen, tap the **+** button at the bottom right and choose **Scan barcode**.
2. Point your camera at the card's barcode. Google's code scanner recognizes it by itself.
3. MyCards opens a new card with the number and barcode type already filled in, and the cursor in
   the store name. Type the store name and tap **Save**.

<!-- TODO screenshot: add-choice.png – Home screen after tapping +: the choice "Scan barcode", "Enter manually" and "Cancel" -->

The scanner runs in Google Play services, so MyCards needs no camera permission. The first time
you scan, Google Play services may need to download the scanner. Wait a moment and try again.

<!-- TODO screenshot: scanner.png – Google's code scanner pointed at a loyalty card barcode -->

### Add a card by hand

If a card has no barcode, or the barcode won't scan:

1. Tap the **+** button at the bottom right and choose **Enter manually**.
2. Enter the store name and the card ID, the number printed on the card. These two fields are
   required and marked with a red asterisk (\*).
3. Tap **Barcode type** and choose the type. You can search by name. Choose **None** if the card
   has no barcode; MyCards then shows only the number.
4. If the barcode contains something other than the card ID, enter it under **Barcode value**.
5. Tap **Save**.

The recommended types are listed first: QR Code, Data Matrix, Aztec, PDF417, EAN-13, EAN-8,
UPC-A, UPC-E, Code 128, Code 39, Code 93, Codabar and ITF. MyCards can scan these, and Catima
knows them too.

Below them are about 90 **experimental** types, for example GS1 DataBar, GS1-128, Code 11, MSI or
Micro QR Code. MyCards can show them, but it can't scan them, shop scanners may not read them, and
Catima doesn't know them. Use them only if no recommended type fits.

<!-- TODO screenshot: card-editor.png – "New card" form with store name, card ID and barcode type filled in -->

## Showing a card

Tap a card in the list. The card screen shows the barcode large, with the number below it. While
it is open, the screen is at full brightness and stays on. Hold the barcode under the shop's
scanner. When you leave the card screen, the brightness goes back to normal.

<!-- TODO screenshot: card-screen.png – Card screen with a large barcode, the card number and "Card 2 of 5" below it -->

### Swipe between cards

Swipe left for the next card and right for the previous one. The order is the order of the list as
it is shown: if you searched or chose a tag, you only swipe through those cards. Swiping stops at
the first and the last card. **Back** always returns to the list.

You can turn swiping off under Settings → Card screen → **Swipe between cards**.

### Make a card a favorite

Tap the star at the top right of the card screen. A filled star means the card is a favorite; tap
it again to remove it from your favorites.

### Edit or delete a card

On the card screen, tap the pencil button at the top right. To delete the card, tap **Delete** in
the editor and confirm.

## Organizing your cards

<!-- TODO screenshot: home-list.png – Home screen with several cards: favorites with a star at the top, the search bar and tag filter below the toolbar -->

### Favorites

Tap the star on the card screen, or turn on **Favorite** in a card's editor. Favorites have a star and always stay above your other
cards.

### Sort by hand

1. Tap the sort button (three lines) in the toolbar. It appears once you have two or more cards.
2. Drag a card by its handle on the right.
3. Tap **Done**.

Favorites can only be moved among the favorites, and other cards only among the other cards. A new
card goes to the end of its group. When you make a card a favorite, or stop it being one, it moves
to the end of its new group. Sorting clears a search or tag filter, so you always sort the whole
list.

<!-- TODO screenshot: sort-mode.png – Sort mode with the "Favorites" and "Other cards" groups and drag handles on the right -->

### Search and tags

Type in the search bar to find cards by store name, card ID or note.

Tags group your cards, for example "Groceries" or "Travel". In the editor's **Tags** section, tap
**Add tags**: you see all your tags, and the ones the card has are checked. Type to filter the
list, and check or uncheck tags. If no tag has the name you typed, tap **Create tag** to add it.
Tap **Done** to apply. Below the search bar on the home screen, tap a tag to show only its cards,
and tap it again to show all cards.

<!-- TODO screenshot: tag-picker.png – "Add tags" dialog: "Tag name" field with a few letters typed, the filtered tag list with checkboxes and the "Create tag" row -->

To combine tags, choose Settings → Card list → **Tag filter** → **Several tags**. Then each tap
turns a tag on or off, and the list shows only cards that have all selected tags, for example
"Groceries" and "Organic". Changing this setting clears the selected tags.

## Card details

All of these are optional. Add them in the card's editor. The editor shows the most important
fields first: **Card** (store name, card ID, barcode), **Appearance** and **Tags**. Then come
**Quick access** (favorite, show on lock screen), **Photos**, **Links** and, at the end,
**More details** (note, validity and balance).

- **Note, balance, valid from and expiry date:** shown on the card screen. The balance unit can be
  anything, for example EUR or points.
- **Color and icon:** under **Appearance**. The icon can be the store name's first letter or your
  own image (the **From the card** row), or one of the built-in icons below it. The color is chosen automatically unless you pick one.
- **Photos:** a photo of the front and of the back of the card, taken with the camera or chosen
  from your gallery. By default they are shown on the card screen below the details. Under
  Settings → Card screen → **Front and back photos** you can choose:
  - **Show in card view:** below the details, as described.
  - **Show via button:** the card screen shows **Show photos** below **Find shop on map**, only
    for cards with photos. It opens the photos large; **Back** returns to the card.
  - **Don't show:** the card screen shows no photos.

  Tap a photo to open it full screen, for example to read the small print on the back. Pinch or
  double-tap to zoom in, and move the zoomed photo with one finger. Without zoom, swipe left or
  right to switch between the photos. **✕** or **Back** closes the photo.

<!-- TODO screenshot: card-photos.png – Photo screen opened with "Show photos": front and back photo of a card, large, below the store name -->

- **Links:** the store's homepage and further websites, each with an optional label. Tap one on the
  card screen to open it in your browser.
- **Shop search:** **Find shop on map** on the card screen searches for the shop in your map app.
  It searches for the store name, or for the **Shop search term** if you entered one.

<!-- TODO screenshot: card-details.png – Card screen scrolled down: balance, expiry date, note, tags, "Find shop on map", homepage and a photo of the card -->

## Share a card

Send a card to someone else who uses MyCards, for example a family card. Open the card and tap the
share button in the toolbar.

- **Show QR code:** the other person taps **+** → **Scan barcode** in MyCards and scans the QR
  code on your screen. All details are sent, except photos and your own icon image. If a card has
  too much data for a QR code, MyCards suggests sending it as a file.
- **Send as file:** sends a file with the card and its photos, for example by Quick Share, e-mail
  or a chat app. The other person saves the file and opens it with **Import** in MyCards.

Your own settings for the card stay with you: favorite, archived, lock-screen tile and its position
in the list. The file has no password, so send it only to people you trust.

When you receive a card, MyCards asks whether to add it. If you already have a card with the same
number and barcode, you choose:

- **Replace:** your card gets the shared details and tags. It stays a favorite, on the lock screen
  and in its place if it was before, and it keeps its photos if the share has none.
- **Add copy:** the shared card is added as another card.

<!-- TODO screenshot: share-qr.png – QR code of a shared card on the card screen -->

## Lock-screen tile

The MyCards tile in Quick Settings shows chosen cards without unlocking your phone.

<!-- TODO screenshot: lock-screen-tile.png – Quick Settings pulled down on the lock screen, with the MyCards tile -->

### Set it up

1. In the editor of each card you want there, turn on **Show on lock screen**.
2. Add the tile: Settings → Lock screen → **Add tile to Quick Settings**, and confirm Android's
   prompt. You can also add it yourself in Android's Quick Settings editor.

### Use it

Pull down Quick Settings, also on the lock screen, and tap **MyCards**. It shows the marked cards,
favorites first and then in your list order, one per page with name, barcode and number. Swipe left
and right between them. **Back** or the power button closes it. Nothing else in MyCards can be
opened from there without unlocking.

Anyone holding your phone can see the marked cards. Only mark cards you are happy to show.

On Android 14, the phone asks you to unlock before the tile opens the cards. On newer Android
versions, the tile opens without unlocking.

<!-- TODO screenshot: lock-screen-cards.png – The MyCards lock-screen view with one card's name, barcode and number -->

## Backup: export and import

Your cards are stored only on your phone. Export them regularly, so you don't lose them when you
change or reset your phone. Tap the export/import button (two arrows) in the toolbar.

<!-- TODO screenshot: backup.png – "Export and import" screen with the format choice, password fields and the Import section -->

### Export

1. Choose the format:
   - **MyCards format:** all data, including photos, tags and the order of your cards. Use it for
     your own backups.
   - **Catima format:** for the Catima app. Catima has no place for some data, for example extra
     websites or built-in icons; MyCards lists what is left out before exporting. If cards use an
     experimental barcode type, MyCards asks whether to change it to QR Code in the file or to
     export these cards without barcode type. Your cards in MyCards stay unchanged.
2. Optionally enter a password, twice. The file is then encrypted (AES-256). Without the password,
   it can't be imported again, so keep it safe.
3. Tap **Export** and choose where to save or send the file, for example a cloud drive.

Exports contain your cards, not your settings.

### Import

Tap **Import** and pick a MyCards or Catima file. If it is protected, enter its password. A file
with a [shared card](#share-a-card) asks whether to replace or add the card.

- Cards from a MyCards file replace cards with the same ID. Your other cards are kept, and the
  order from the file is restored.
- Cards from a Catima file are always added as new cards, at the end of the list.
- With **Clean import**, all cards that aren't in the file are deleted first.

### Android backup

Android can also back up MyCards' data, including cards and photos, to your Google account. This
depends on your phone's backup settings. An export file is still the safest backup.

## Settings

Tap the settings button (gear) in the toolbar.

- **Appearance:** the theme (system default, light or dark) and the language (system default,
  English or Deutsch). The language also applies to the lock-screen tile, and you can change it in
  Android's app settings too.
- **Card list:** filter by one tag at a time or by several tags.
- **Card screen:** turn swiping between cards on or off, and choose how front and back photos
  are shown.
- **Lock screen:** add the lock-screen tile.
- **Privacy:** two switches to send crash reports and usage data. Both are off until you turn them
  on, and the app shows what is sent first. They never contain your cards. **Sent data** lists the
  last 20 reports exactly as they were sent. Below them is the privacy policy.
- **Help:** **Show tour** to see the tour again, this manual, **Contact developer** to write to the
  developer by email or on GitHub, and **Rate MyCards** to rate the app on Google Play.
- **About:** the source code, the licenses and the app version.

<!-- TODO screenshot: settings.png – Settings screen with the Appearance, Card list, Card screen, Lock screen, Privacy, Help and About groups -->

## Troubleshooting

**The scanner doesn't open.** It runs in Google Play services. If MyCards says the scanner is being
downloaded, wait a moment and try again. Otherwise update Google Play services in the Play Store.

**A barcode won't scan.** Try more light, hold the card flat and keep it still. If it still fails,
add the card by hand.

**"This barcode cannot be displayed."** The card ID or barcode value doesn't fit the barcode type,
for example letters in an EAN-13 barcode. Edit the card and check both.

**Imported Catima cards have no barcode.** Their barcode type isn't supported by MyCards. The card
ID is still shown.

**"This file was created by a newer version of MyCards."** Update MyCards, then import again.

**The tile asks me to unlock.** This is how Android 14 works, see
[Lock-screen tile](#lock-screen-tile).

## Contact

Questions and bug reports: [GitHub issues](https://github.com/mdelta/mycards/issues). Privacy
questions: see the [privacy policy](privacy).
