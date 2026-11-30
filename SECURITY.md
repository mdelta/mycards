# Security policy

## Reporting a vulnerability

Please don't report security problems in public issues.

Report them privately through GitHub instead: open the repository's **Security** tab and choose
**Report a vulnerability** ([direct link](https://github.com/mdelta/mycards/security/advisories/new)).
Only the maintainers can see the report. Please include the app version, your Android version and
the steps to reproduce the problem.

## Supported versions

Security fixes are made for the latest release on Google Play and GitHub.

## How the project finds vulnerabilities

Dependabot alerts for npm and Android libraries, CodeQL analysis on every pull request and daily,
dependency review on every pull request, and secret scanning. See
[ADR-0022](docs/architecture/adr/0022-vulnerability-management.md).
