// Checks the Play "What's new" text of a release (ADR-0008): every store listing language in
// fastlane/metadata/android/ needs changelogs/<version code>.txt with 1 to 500 characters.
// `node scripts/release-notes.mjs 10203`
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_LENGTH = 500;
const code = process.argv[2] ?? '';
if (!/^\d+$/.test(code)) {
  console.error(`Expected a version code like 10203, got "${code}".`);
  process.exit(1);
}

const metadata = join('fastlane', 'metadata', 'android');
const languages = readdirSync(metadata, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const errors = [];
for (const language of languages) {
  const file = join(metadata, language, 'changelogs', `${code}.txt`);
  if (!existsSync(file)) {
    errors.push(`${file} is missing.`);
    continue;
  }
  const length = [...readFileSync(file, 'utf8').trim()].length;
  if (length === 0) errors.push(`${file} is empty.`);
  if (length > MAX_LENGTH) errors.push(`${file} has ${length} characters; Play allows ${MAX_LENGTH}.`);
}
if (languages.length === 0) errors.push(`${metadata} has no store listing languages.`);

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  console.error('Add the "What\'s new" text for this version before tagging (docs/release.md).');
  process.exit(1);
}
console.log(`Release notes for version code ${code} found for: ${languages.join(', ')}.`);
