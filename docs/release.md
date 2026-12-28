# Release checklist

How MyCards gets to Google Play (ADR-0008). Pushing a tag like `v1.0.0` runs
[the release workflow](../.github/workflows/release.yml). It builds the signed app bundle and APK,
uploads the source maps to Sentry and the app bundle and store listing to Google Play
**internal testing**, and creates the GitHub release with the app bundle, APK and SBOM.

## One-time setup

### 1. Upload key

Create it once on your PC and keep the file and passwords safe (e.g. in a password manager). If you
lose it, Google can reset it, which takes a few days. `keytool` comes with the JDK:

```sh
keytool -genkeypair -v -keystore mycards-upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
```

Base64 for the GitHub secret:

- Windows (PowerShell): `[Convert]::ToBase64String([IO.File]::ReadAllBytes("mycards-upload.jks")) | Set-Clipboard`
- Linux/macOS: `base64 -w0 mycards-upload.jks`

Never commit the key file.

### 2. Play Console

1. Create the app: name "MyCards", default language English (United States), app, free.
2. Fill in **App content**: privacy policy URL `https://mdelta.github.io/mycards/privacy`, ads (none),
   app access (no login), content rating, target audience, data safety (below).
3. Turn on Play App Signing (default for new apps) with your upload key.
4. **First upload by hand:** Testing → Internal testing → create a release and upload the AAB of
   the first GitHub release (or a local build signed with the upload key). Add yourself as tester.
5. Service account for the workflow: in Google Cloud Console, create a project and a service account
   and download its JSON key. Enable the "Google Play Android Developer API". In Play Console →
   Users and permissions, invite the service account's email with these app permissions for MyCards:
   - "Release apps to testing tracks"
   - "Manage testing tracks and edit tester lists"
   - "Manage store presence" (older name: "Edit store listing, pricing and distribution"): fastlane
     uploads the store texts, graphics and screenshots together with the app bundle.

   New permissions can take hours to reach the API. Until then the upload fails with "The caller
   does not have permission". For the first release, the service account had to be made Admin. If
   the permissions above still fail, grant Admin for the MyCards app only, never for the whole
   account, and go back to the permissions above once an upload with them works. The JSON key then
   controls the app in Play Console, so keep it only in the GitHub secret.

Personal developer accounts created after November 2023 must run a closed test with at least 12
testers for 14 days before they can publish to production.

### 3. GitHub

Settings → Secrets and variables → Actions:

| Name                               | Kind     | Value                                                                                |
| ---------------------------------- | -------- | ------------------------------------------------------------------------------------ |
| `ANDROID_UPLOAD_KEYSTORE_BASE64`   | Secret   | The upload key file in Base64 (step 1)                                               |
| `ANDROID_UPLOAD_KEYSTORE_PASSWORD` | Secret   | Keystore password                                                                    |
| `ANDROID_UPLOAD_KEY_ALIAS`         | Secret   | `upload`                                                                             |
| `ANDROID_UPLOAD_KEY_PASSWORD`      | Secret   | Key password (the same as the keystore password if you didn't set another one)       |
| `PLAY_SERVICE_ACCOUNT_JSON`        | Secret   | Content of the service account's JSON key                                            |
| `SENTRY_DSN`                       | Secret   | Already set (ADR-0018)                                                               |
| `SENTRY_AUTH_TOKEN`                | Secret   | Sentry → Settings → Auth Tokens, scope `project:releases`                            |
| `SENTRY_ORG`                       | Variable | Sentry organization slug                                                             |
| `SENTRY_PROJECT`                   | Variable | Sentry project slug                                                                  |
| `PLAY_RELEASE_STATUS`              | Variable | `draft` until Google has reviewed the app once, then delete it (default `completed`) |

Without `PLAY_SERVICE_ACCOUNT_JSON` or `SENTRY_AUTH_TOKEN` the workflow skips that upload with a
warning. Without the upload key it fails.

## Data safety form (draft)

- **Data collected, optional:** crash logs, diagnostics and app interactions (only after the user
  turns on "Send crash reports" or "Send usage data", ADR-0018); not shared, encrypted in transit,
  user can stop it in Settings. Google ML Kit's barcode scanner sends usage metrics to Google
  (ADR-0010): diagnostics / app performance, collected by a Google library.
- **Not collected:** card data, photos, location, contacts, personal identifiers. Cards stay on the
  device; backups are files the user saves (ADR-0004, ADR-0014).
- **Deletion:** no account; uninstalling deletes all data on the device.

Check the answers against the [privacy policy](privacy.md) before submitting.

## Each release

1. Check that `main` is green and the store listings in `fastlane/metadata/android/en-US/` and
   `de-DE/` are up to date. Phone screenshots (at least 2, English only) are generated: put the raw
   screenshots and their captions in `store/screenshots/` (`captions.json`), run
   `npm run screenshots:store` and commit the result in `en-US/images/phoneScreenshots/`.
2. Write the Play "What's new" text for every listing language (`en-US`, `de-DE`) in
   `fastlane/metadata/android/<language>/changelogs/<version code>.txt` (for example `10100.txt` for
   `v1.1.0`, see step 3), at most 500 characters, written for users. Merge it to `main` before
   tagging. Without this file the release workflow stops before it builds anything.
3. Tag and push: `git tag v1.0.0` then `git push origin v1.0.0`. Minor and patch go from 0 to 99;
   each release needs a higher version than the last. The version code is
   `MAJOR × 10000 + MINOR × 100 + PATCH`.
4. When the workflow is done, test the internal release from Play.
5. Promote it in Play Console: closed testing, then production. Play takes the "What's new" text
   along.

If the Play upload fails after the version was uploaded once, tag a new patch version; Play doesn't
accept a version code twice.
