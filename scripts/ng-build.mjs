// Runs `ng build`, passing the Sentry DSN from the SENTRY_DSN environment variable (ADR-0018).
// Without it, the app hides the crash report and usage data switches.
// The Angular CLI runs directly with Node, without a shell, so the quotes of the define value
// survive on Windows too (cmd.exe would strip them).
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const ng = createRequire(import.meta.url).resolve('@angular/cli/bin/ng.js');
const args = [ng, 'build', ...process.argv.slice(2)];
if (process.env.SENTRY_DSN) {
  args.push('--define', `SENTRY_DSN=${JSON.stringify(process.env.SENTRY_DSN)}`);
}
const { status } = spawnSync(process.execPath, args, { stdio: 'inherit' });
process.exit(status ?? 1);
