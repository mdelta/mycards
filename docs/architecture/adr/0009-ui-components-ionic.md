# ADR-0009: UI components – Ionic Framework

- Status: accepted
- Date: 2026-11-08, colors added 2026-12-07
- arc42 reference: 4.2

## Context

Angular is the UI framework (ADR-0002). A component library is needed for a mobile look & feel.

## Options

Ionic Framework (`@ionic/angular`), Angular Material, own design.

## Decision

Use **Ionic Framework components first**. Own components only where Ionic has no suitable one.

Colors (PO 2026-12-07):

- The main Ionic color (`primary`) is the logo teal: `#0F766E` in the light theme and the lighter
  `#14B8A6` in the dark theme, set in `src/theme/variables.scss`. Fields, buttons, switches, chips
  and "+" use it.
- Fields don't turn green when their form check passes (Ionic's `success` highlight); they use the
  main color while active. Red (`danger`) still marks errors.
- Group titles (`ion-list-header`) on all screens use the main color, semi-bold and slightly
  smaller, like Android's own settings.

## Consequences

- Ionic components and theming (incl. dark mode) are used across the app.
- Ionic integrates with Capacitor (same vendor), Angular routing and gestures (e.g. swipe lists).
