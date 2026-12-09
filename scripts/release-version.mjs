// Turns a release tag into the Android version (ADR-0008): v1.2.3 → version name 1.2.3, version code 10203.
// Prints the two lines for $GITHUB_ENV: `node scripts/release-version.mjs v1.2.3 >> "$GITHUB_ENV"`.
const tag = process.argv[2] ?? '';
const match = /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag);
if (!match) {
  console.error(`Release tags look like v1.2.3, got "${tag}".`);
  process.exit(1);
}
const [major, minor, patch] = match.slice(1).map(Number);
if (minor > 99 || patch > 99) {
  console.error(`Minor and patch must be 0 to 99, got "${tag}".`);
  process.exit(1);
}
const code = major * 10000 + minor * 100 + patch;
// Google Play accepts version codes from 1 to 2100000000.
if (code < 1 || code > 2100000000) {
  console.error(`"${tag}" gives the version code ${code}, which Google Play doesn't accept.`);
  process.exit(1);
}
console.log(`MYCARDS_VERSION_NAME=${major}.${minor}.${patch}`);
console.log(`MYCARDS_VERSION_CODE=${code}`);
