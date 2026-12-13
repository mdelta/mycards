# MyCards

Android app for managing loyalty cards – scan, store locally, and present barcodes quickly.
Built with Capacitor, Angular and Ionic (TypeScript).

MyCards keeps loyalty and membership cards on the phone. Scan a card's barcode once, then show it at
the checkout in seconds. There is no account and no server of our own: all cards stay on the device.

Status: in development; the first Google Play release is being prepared. Requires Android 14 or
newer.

## Features

- **Add cards:** tap **+** and scan the barcode with Google's code scanner (no camera permission
  needed), or type the number and pick the barcode type. All 13 types Google's scanner reads are
  supported: QR Code, Data Matrix, Aztec, PDF417, EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39,
  Code 93, Codabar and ITF.
- **Show cards:** the barcode is shown large at full screen brightness; swipe between cards.
- **Organize:** favorites, manual sorting by drag and drop, search, tags, colors and icons.
- **Card details:** notes, balance, valid-from and expiry dates, front and back photos, website
  links and a shop search in the map app.
- **Lock screen:** a Quick Settings tile shows chosen cards, also from the lock screen.
- **Backup:** export all cards to a file, optionally protected with a password, and import it again.
  Catima exports can be imported, and cards can be exported in Catima format.
- **Privacy:** crash reports and weekly usage data (via Sentry) are off unless the user turns them on,
  and never contain card content.

## Documentation

- [Website](https://apps.orisian.de/mycards) (source: [mdelta/mycards-www](https://github.com/mdelta/mycards-www), ADR-0025)
- [User manual](https://mdelta.github.io/mycards/manual) (source: [docs/manual.md](docs/manual.md))
- [Privacy policy](https://mdelta.github.io/mycards/privacy) (source: [docs/privacy.md](docs/privacy.md))
- Google Play store listing: [fastlane/metadata/android/en-US/](fastlane/metadata/android/en-US/)
- [Release checklist](docs/release.md): signing, Play Console setup, secrets, data safety draft
- Logo and store graphics: [branding/](branding/README.md)

The manual and the privacy policy are published with GitHub Pages from `docs/`
([docs/\_config.yml](docs/_config.yml)).

## Support

Report bugs, give feedback or ask questions in [GitHub issues](https://github.com/mdelta/mycards/issues),
or use **Settings → Help → Contact developer** in the app. Please report security problems
privately, as described in [SECURITY.md](SECURITY.md).

## Architecture

MyCards is a web app in a native Android shell (ADR-0001): Angular and Ionic for the UI, Capacitor
for native features. Cards are stored in a local SQLite database (ADR-0003). Native code is limited
to two small Kotlin parts: the lock-screen tile (ADR-0006) and the screen-brightness plugin
(ADR-0017).

The code has three layers under `src/app/`:

- `domain/`: models, ports and framework-independent services; ESLint keeps Angular, Ionic and
  Capacitor out of it.
- `infrastructure/`: adapters for the ports (SQLite, ML Kit scanner, files, Sentry, maps).
- `ui/`: Ionic pages and components.

Architecture documents:

- Architecture (arc42): [docs/architecture/arc42.md](docs/architecture/arc42.md); source code
  layout in section 5.2
- Architecture decisions: [docs/architecture/adr/](docs/architecture/adr/)
- Implementation plan: [docs/implementation-plan.md](docs/implementation-plan.md)
- Roadmap for releases after 1.0: [docs/roadmap.md](docs/roadmap.md)
- File formats: [MyCards backup](docs/formats/mycards-backup.md),
  [Catima export](docs/formats/catima-export.md)
- Security policy and vulnerability reporting: [SECURITY.md](SECURITY.md); vulnerability management
  in [ADR-0022](docs/architecture/adr/0022-vulnerability-management.md)

Every implementation step must reference the relevant arc42 section or ADR.

## Development

Requirements: Node.js (version in `.nvmrc`), JDK 21, Android SDK (platform 37), Android Studio
2026.1.4 or newer if you use it (ADR-0023).

```bash
npm ci
npm start                   # web dev server
npm run lint                # ESLint + Prettier
npm test                    # unit (Vitest) and e2e (Playwright) tests
npm run test:coverage       # unit tests with coverage report in coverage/app/ (goal: 80 % lines)
npm run android:build:debug # debug APK in android/app/build/outputs/apk/debug/

adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

The npm scripts also work on Windows (cmd.exe and PowerShell). Builds with the `SENTRY_DSN`
environment variable set include the opt-in crash reports and usage data (ADR-0018); builds without
it hide them.

CI ([.github/workflows/](.github/workflows/)) runs lint, tests and the Android build on every pull
request, plus CodeQL and dependency review. Dependabot keeps dependencies up to date
([.github/dependabot.yml](.github/dependabot.yml)).

## License

GNU General Public License v3 or later (`GPL-3.0-or-later`) – see [LICENSE](LICENSE).
