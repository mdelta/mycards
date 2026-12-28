# ADR-0008: Releases via GitHub Actions

- Status: accepted
- Date: 2026-11-08, tooling decided 2026-12-08 (arc42 Q-14)
- arc42 reference: 7

## Context

The app is distributed via Google Play. Releases shall be done via GitHub CI. The PO has a personal
Google Play developer account. The store listing is kept in the fastlane metadata layout
(`fastlane/metadata/android/en-US/`).

## Options (Q-14)

- Upload tool: (a) fastlane supply; (b) Gradle Play Publisher; (c) a third-party GitHub Action.
- Trigger: (a) pushing a version tag; (b) manual workflow run; (c) every push to `main`.
- Automatic tracks: (a) internal testing only; (b) up to closed testing; (c) up to production.
- GitHub release files: (a) signed APK, app bundle and SBOM; (b) app bundle and SBOM; (c) SBOM only.

## Decision

GitHub Actions builds the Angular app, syncs Capacitor, builds a signed Android App Bundle (AAB)
and APK and uploads the AAB to Google Play (PO decisions, 2026-12-08):

- **Trigger:** pushing a tag `vMAJOR.MINOR.PATCH` runs `.github/workflows/release.yml`.
- **Version from the tag:** version name `MAJOR.MINOR.PATCH`, version code
  `MAJOR × 10000 + MINOR × 100 + PATCH` (`v1.0.0` → `1.0.0` / `10000`; minor and patch 0–99),
  computed by `scripts/release-version.mjs`. Local builds are `0.0.0-dev` / `1`.
- **Signing:** the upload key comes from GitHub Secrets; Gradle reads it from environment variables
  and leaves local builds unsigned. Play App Signing re-signs the AAB for users.
- **Upload tool:** fastlane supply (`fastlane/Fastfile`, Ruby gems pinned in `Gemfile.lock`),
  which also uploads the store text and graphics from `fastlane/metadata`.
- **Release notes (PO 2026-12-23):** every release has the Play "What's new" text in
  `fastlane/metadata/android/<language>/changelogs/<version code>.txt` (at most 500 characters, for
  users), which fastlane supply uploads with the app bundle. `scripts/release-notes.mjs` stops the
  release workflow before the build if the file is missing, empty or too long, for every store
  listing language. No `default.txt`, so old notes are never shown again.
- **Store screenshots (PO 2026-12-28):** each phone screenshot gets a caption above it in the
  app's teal (ADR-0009). The raw screenshots and captions live in `store/screenshots/`;
  `npm run screenshots:store` (`scripts/store-screenshots.mjs`, Playwright's Chromium) writes the
  captioned images to `fastlane/metadata/android/en-US/images/phoneScreenshots/`, which are
  committed and uploaded by fastlane supply.
- **Track:** internal testing only. The PO promotes a release to closed testing or production in
  Play Console, so nothing reaches users by accident.
- **GitHub release:** signed APK (installs without Play), AAB and the combined SBOM (ADR-0020),
  with generated release notes.
- **Sentry:** the release build creates hidden source maps, uploads them with the Sentry CLI to the
  release `mycards@<version name>+<version code>` (ADR-0018) and removes them before the app is
  packaged.
- Without the Play or Sentry secrets the workflow skips that upload with a warning; without the
  upload key it fails.

## Consequences

- Secrets (never in the repository): `ANDROID_UPLOAD_KEYSTORE_BASE64`,
  `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD`,
  `PLAY_SERVICE_ACCOUNT_JSON`, `SENTRY_AUTH_TOKEN`, plus the existing `SENTRY_DSN`. Variables:
  `SENTRY_ORG`, `SENTRY_PROJECT`, optional `PLAY_RELEASE_STATUS`. Setup: `docs/release.md`.
- Google's API can't create an app: the first AAB is uploaded by hand in Play Console. Until Google
  has reviewed the app once, Play accepts only draft releases (`PLAY_RELEASE_STATUS=draft`).
- New personal developer accounts need a closed test with at least 12 testers for 14 days before
  production; that stays a manual Play Console step.
- The GitHub APK is signed with the upload key, the Play version with Google's app signing key.
  Android doesn't update one with the other; users must uninstall to switch.
- Each tag needs a new, higher version; a failed Play upload is repeated with a new patch version.
- Dependabot also updates the Ruby gems (`bundler`).
