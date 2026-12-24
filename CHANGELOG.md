# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.2.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.2.0] - 2026-12-05

### Changed

- Declared for the United States and Canada only (`countries: ["US", "CA"]`):
  the Gladys catalog of an instance located elsewhere no longer lists it in its
  browse views (the search still finds it). Requires Gladys 5.3.0 or later.

## [1.1.0] - 2026-12-02

### Added

- Neurio / Generac PWRview cloud integration: live consumption and generation power, daily energy, one device per sensor.
- Scene trigger "High consumption", scene action "Refresh Neurio readings" and the "Neurio power" dashboard widget.
- Manifest texts and documentation in English, French, German and Spanish.

### Removed

- The demo devices, weather provider and demo scene/widget entries of the template.

### Changed

- The SDK is at its latest version (`@gladysassistant/integration-sdk` 0.16.1).

[Unreleased]: https://github.com/gboulvin/gladys-neurio-generac-pwrview/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/gboulvin/gladys-neurio-generac-pwrview/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gboulvin/gladys-neurio-generac-pwrview/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-neurio-generac-pwrview/releases/tag/v1.1.0
