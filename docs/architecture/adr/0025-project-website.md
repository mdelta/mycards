# ADR-0025: Project website

- Status: accepted
- Date: 2026-12-09
- arc42 reference: 7, 8

## Context

MyCards needs a public page that presents the app before and after the Google Play release, with
links to the source code, the privacy policy and GitHub issues. GitHub Pages from `docs/` already
publishes the privacy policy and the user manual (ADR-0019). The app isn't on Google Play yet, so
there is no store link or QR code.

## Options

- Location: (a) own repository `mdelta/mycards-www`; (b) a page in `docs/` on GitHub Pages.
- Technology: (a) plain HTML and CSS; (b) a CSS library such as Pico.css; (c) a site generator such
  as Jekyll or Astro.
- Hosting: (a) web server at <https://apps.orisian.de/mycards>; (b) GitHub Pages.

## Decision

- [DECIDED] **Own repository [`mdelta/mycards-www`](https://github.com/mdelta/mycards-www)**
  (GPL-3.0-or-later), published at <https://apps.orisian.de/mycards> on a web server and deployed
  with GitHub Actions (PO 2026-12-09).
- [DECIDED] **One static page in plain HTML and CSS:** no framework, no build step, no JavaScript,
  no cookies, no tracking and no third-party requests (system fonts, own images), in line with the
  app's privacy promise. Mobile-first, light and dark mode follow the system, colors as in the app
  (ADR-0009). English only (ADR-0012).
- [DECIDED] **Content from the Play listing and this README;** logo, icons and the Open Graph image
  come from `branding/` and `fastlane/metadata/android/en-US/images/`. "Coming soon to Google Play"
  as plain text until the release; no screenshots until real device screenshots exist.
- [DECIDED] **Links:** GitHub, GitHub issues, privacy policy, user manual, security policy and the
  imprint at <https://legal.orisian.de>. The privacy policy and the manual stay single-sourced in
  `docs/` (ADR-0019) and are linked, not copied. No email address on the page.

## Consequences

- Texts on the website must be updated with user-visible changes to the app, like the manual and the
  store listing.
- After the Google Play release, the website gets the store link (and optionally a QR code), and the
  Play Console website field can point to it instead of the GitHub repository.
