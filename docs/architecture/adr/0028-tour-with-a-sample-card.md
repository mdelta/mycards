# ADR-0028: Tour with a sample card

- Status: accepted
- Date: 2026-12-28
- arc42 reference: 1.1 (F-25), 6.4, 8

## Context

Roadmap item RM-14 (version 1.2), suggested by the closed-test feedback for 1.1. A new user sees an
empty card list that only explains "+". The tour should show the main features where they are in
the app. Several of them (full brightness on the card screen, tags, "Show on lock screen", the tag
filter) only appear once a card exists, and a new user has none.

## Options

- Form: (a) intro screens before the card list; (b) tips that point at the real buttons; (c) only a
  richer empty card list.
- Buttons that need a card: (a) tips per screen, each shown once when the screen first appears;
  (b) all tips at the first start, some without a button to point at; (c) a sample card for the
  tour, deleted afterwards.
- Who sees it: (a) new installs only; (b) also existing users after the update; (c) nobody
  automatically.

## Decision

- [DECIDED] **Tips that point at the real buttons (PO 2026-12-28),** one after another. A dark
  layer covers the screen, leaves the button free and shows the tip next to it. Taps outside the tip
  do nothing, so the tour can't get lost on another screen.
- [DECIDED] **A sample card for the tour (PO 2026-12-28):** "Sample card" with an EAN-13 barcode
  and the tag "Sample", in the app language. It is a normal card in the database, not shown on the
  lock screen. The tour moves between the real screens.
- [DECIDED] **Topics and order (PO 2026-12-28):** "+" (scan or type a card) → backup button (all
  data stays on the phone, backups) → sample card screen (show at checkout, full brightness) →
  editor: tags, then "Show on lock screen" (lock-screen tile) → tag filter on the card list → last
  tip.
- [DECIDED] **Last tip (PO 2026-12-28)** on the card list, with "Scan first card", "Import" and
  "Start". "Scan first card" opens the scanner, or the editor if there is no scanner (browser).
  "Import" opens the backup page.
- [DECIDED] **Easy to cancel (PO 2026-12-28):** every tip has "End tour", and Android's Back button
  ends the tour too. Ending at any point deletes the sample card right away; its tag disappears
  with it if no other card uses it.
- [DECIDED] **No leftovers:** the sample card's id is kept in the settings until it is deleted. If
  the app is closed during the tour, the card list deletes the sample card at the next start.
- [DECIDED] **Who sees it (PO 2026-12-28):** it starts by itself on the card list when there are no
  cards and the tour has never started. The settings remember that it started, so it doesn't come
  back after "End tour". Settings → Help → "Show tour" starts it again at any time.
- [DECIDED] Texts in English and German (ADR-0027). The tour sends nothing and records no usage
  data of its own (ADR-0018).

## Consequences

- No new library and no native code: the tour is an Angular component over the router outlet.
- Pages mark tour targets with `data-tour` attributes; a renamed or removed button shows its tip in
  the middle of the screen instead of failing.
- Opening the sample card counts like any opened card in the weekly usage summary, if the user
  turned usage data on.
- Two new settings keys, `tourStarted` and `tourSampleCard` (ADR-0019); like all settings, they
  are not exported.
- The manual describes the tour.
