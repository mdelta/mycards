# ADR-0023: Capacitor 9, Android Gradle plugin 9 and Gradle 9

- Status: accepted
- Date: 2026-12-02
- arc42 reference: 2, 4.1, 8

## Context

Dependabot proposed Gradle 9.9.3 (Gradle PR #24) and 32 npm updates (npm PR #25); both failed CI:

- Gradle 9.6 and newer removed an internal API that Android Gradle plugin 8.13 uses, so Gradle 9
  needs Android Gradle plugin 9. The Android Gradle plugin version comes with the Capacitor
  version: Capacitor 8 uses 8.13, Capacitor 9 (released 2026-11-30) uses 9.4.1.
- Angular 22.3 supports only TypeScript 6.0, so TypeScript 7 stops `npm ci`.
- `sql.js` 1.17 breaks the browser database: `jeep-sqlite` has older `sql.js` code built in, and the
  WebAssembly file we copy from our `sql.js` package must match it (arc42 §8).

A test migration to Capacitor 9 showed: `@capacitor-community/screen-brightness` 8.0.0 doesn't
build with Android Gradle plugin 9 (it uses the removed `proguard-android.txt`), and no fixed
release exists. The other community plugins (keep-awake, SQLite, ML Kit, file picker) have no
Capacitor 9 release yet but build and work with it.

## Options

1. Stay on Capacitor 8 and Gradle 8; take the working updates and ignore Gradle 9 for now.
2. Migrate to Capacitor 9, Android Gradle plugin 9 and Gradle 9 now. For the brightness plugin:
   (a) set the brightness with our own small native plugin; (b) patch the plugin's build file
   during `npm install` until a fixed release exists.
3. Release builds with R8 code shrinking, as Capacitor 9 suggests: (a) on; (b) off for now.

## Decision

Option 2 with (a), and R8 off (3b) (PO decision, 2026-12-02):

- Capacitor 9 with the official plugins in version 9, Android Gradle plugin 9.4.1 and Gradle 9.9.3,
  migrated with `npx cap migrate`. Compile and target SDK 37 (Android 17); the minimum stays
  Android 14 (ADR-0011).
- The Kotlin Gradle plugin is removed: Android Gradle plugin 9 includes Kotlin support, which the
  lock-screen tile uses (ADR-0006).
- `@capacitor-community/screen-brightness` is replaced by the app's own `BrightnessPlugin.kt`. It
  sets the brightness of the app's window like the plugin did (0 to 1, -1 restores the user's
  brightness); `PresentationMode` uses it (ADR-0017).
- Release builds keep `minifyEnabled false`, to avoid release-only failures before the first
  release. Turning on R8 needs a tested release build on a device.
- Edge-to-edge display is turned on in `MainActivity`, as in the Capacitor 9 template.
- Cordova support is removed from the Android project; the app uses no Cordova plugins.
- Dependabot ignores TypeScript 6.1 and newer and `sql.js` newer than 1.11.0, until Angular and
  `jeep-sqlite` support them.
- `@capacitor/cli` 9.0.0 depends on `tar` 7, which has high-severity vulnerabilities fixed only in
  `tar` 8. An npm override uses `tar` 8 for the CLI; it only calls `extract({ file, cwd })`, which
  works the same in `tar` 8. Remove the override once the CLI depends on `tar` 8.

## Consequences

- Android Studio 2026.1.4 or newer is needed; JDK 21 and Node 24+ (we use Node 26) stay.
- The community plugins run with Capacitor 9 before their maintainers support it. Their updates are
  checked as they come, and the app is tested on an emulator after this upgrade.
- Edge-to-edge changes how the app is laid out under the status and navigation bars; checked on the
  emulator. With Android System WebView 140 or newer, the app draws behind the navigation bar, and
  Ionic adds its height only to footers. So `global.scss` adds it (`--ion-safe-area-bottom`) below
  the scrolling content of every page and to the "+" button; `e2e/safe-area.spec.ts` checks both.
- Native library updates change the generated license list (ADR-0019); Dependabot doesn't
  regenerate it, so its Gradle PRs fail that CI check until `npm run licenses:android` is run and
  committed.
