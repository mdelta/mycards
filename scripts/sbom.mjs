// Builds one CycloneDX SBOM for the npm packages and the Android libraries of the app (N-03, ADR-0020):
// dist/sbom/mycards.cdx.json. Run `npm run android:sync` first, so Gradle sees the Capacitor plugins.
// The release workflow sets MYCARDS_VERSION_NAME, the version of the app component; otherwise 0.0.0-dev.
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const outDir = 'dist/sbom';
const npmBomFile = `${outDir}/npm.cdx.json`;
const androidBomFile = 'android/app/build/reports/cyclonedx-direct/bom.json';
const bomFile = `${outDir}/mycards.cdx.json`;

function run(args) {
  const { status } = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}

mkdirSync(outDir, { recursive: true });
// The package exports no path to its CLI, so it is taken from node_modules.
const cyclonedxNpm = 'node_modules/@cyclonedx/cyclonedx-npm/bin/cyclonedx-npm-cli.js';
run([cyclonedxNpm, '--omit', 'dev', '--flatten-components', '--spec-version', '1.6', '--output-file', npmBomFile]);
run(['scripts/gradlew.mjs', '-q', ':app:cyclonedxDirectBom']);

const npmBom = JSON.parse(readFileSync(npmBomFile, 'utf8'));
const androidBom = JSON.parse(readFileSync(androidBomFile, 'utf8'));
const app = npmBom.metadata.component;
const npmApp = app['bom-ref'];
const androidApp = androidBom.metadata.component['bom-ref'];
// The same version as the Android app (android/app/build.gradle).
const version = process.env.MYCARDS_VERSION_NAME ?? '0.0.0-dev';
app.purl = app.purl?.replace(`@${app.version}`, `@${version}`);
app.version = version;
app['bom-ref'] = `mycards@${version}`;

// Merges entries with the same bom-ref; the Android app project becomes part of the npm app component.
const refOf = (ref) => (ref === androidApp || ref === npmApp ? app['bom-ref'] : ref);
const components = new Map();
for (const component of [...(npmBom.components ?? []), ...(androidBom.components ?? [])]) {
  if (component['bom-ref'] !== androidApp && !components.has(component['bom-ref'])) {
    components.set(component['bom-ref'], component);
  }
}
const dependencies = new Map();
for (const { ref, dependsOn = [] } of [...(npmBom.dependencies ?? []), ...(androidBom.dependencies ?? [])]) {
  const merged = dependencies.get(refOf(ref)) ?? new Set();
  dependsOn.forEach((dependency) => merged.add(refOf(dependency)));
  dependencies.set(refOf(ref), merged);
}

const bom = {
  bomFormat: 'CycloneDX',
  specVersion: '1.6',
  serialNumber: `urn:uuid:${randomUUID()}`,
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    tools: { components: [...npmBom.metadata.tools.components, ...(androidBom.metadata.tools?.components ?? [])] },
    component: app,
  },
  components: [...components.values()],
  dependencies: [...dependencies].map(([ref, dependsOn]) => ({ ref, dependsOn: [...dependsOn] })),
};
writeFileSync(bomFile, `${JSON.stringify(bom, null, 2)}\n`);
console.log(`${bomFile}: ${bom.components.length} components`);
