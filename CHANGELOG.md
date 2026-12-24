# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- An Actron cloud server that never answers no longer blocks the integration for up to five minutes: every request now gives up after 15 seconds.

## [1.1.0] - 2026-12-13

### Added

- First version of the Actron Air integration (Neo and Que systems, through the Actron cloud): one device per air conditioner (power, mode, fan speed, target temperature, room temperature, humidity) and per zone (on/off, temperature, target temperature).
- Scene triggers `mode_changed` and `system_offline`, scene actions `set_mode` and `refresh`, dashboard widget `actron_status`.
- "Test the connection" button, e-mail and password configuration, refresh interval.
- English, French, German and Spanish manifest texts and documentation, and a cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Fixed

- The e-mail field of the configuration screen now uses the `string` type, the one the store accepts (it was `text`).

### Removed

- The template demo devices, the Open-Meteo example and their tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-actron-air/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-actron-air/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-actron-air/releases/tag/v1.1.0
