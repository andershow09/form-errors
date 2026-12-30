# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] - 3.0.0

### Changed
- **Breaking** — the library now targets Angular `^21.2.28 || ^22.0.0`, RxJS `^7.5.0` and Ionic Angular 7 or 8. Applications using Angular 17–19 can stay on `form-errors@2`.
- Build with Angular 21 and TypeScript 5.9. Run the test suite without Zone.js.
- React to form control events including touch, dirty state, reset and asynchronous validation in zoneless applications.

## [2.0.0] - 2026-09-30

### Added
- `IonFormErrorsComponent` — Standalone component for displaying form validation errors
- `IonFormErrorsDirective` — Directive for inline error display via Ionic's `errorText` API
- `provideIonFormErrors()` — Global configuration provider with default messages
- `ErrorMessages` interface supporting both static strings and dynamic functions
- `DisplayStrategy` type for controlling error visibility (`dirty`, `touched`, `dirtyOrTouched`, `immediate`)
- Unit tests with Vitest and 80%+ coverage thresholds
- Full documentation with API reference and migration guide

### Changed
- Complete rewrite from scratch — no code from v1 was reused
- Angular 17-19+ support (was Angular 5)
- Ionic 7/8 support (was Ionic 2/3)
- Standalone components (was NgModule-based)
- Angular Signals (was imperative)
- TypeScript strict mode (was `any`-typed)

### Removed
- `FormErrorsModule` (NgModule) — replaced by Standalone imports
- `ionic-angular` dependency — replaced by `@ionic/angular`
- `font-awesome` dependency — uses inline SVG icon
- `IonicModule.forRoot()` circular reference
