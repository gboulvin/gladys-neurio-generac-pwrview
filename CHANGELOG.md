# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-02

### Added

- Neurio / Generac PWRview cloud integration: live consumption and generation power, daily energy, one device per sensor.
- Scene trigger "High consumption", scene action "Refresh Neurio readings" and the "Neurio power" dashboard widget.
- Manifest texts and documentation in English, French, German and Spanish.

### Removed

- The demo devices, weather provider and demo scene/widget entries of the template.

### Changed

- The SDK is at its latest version (`@gladysassistant/integration-sdk` 0.16.1).

[Unreleased]: https://github.com/gboulvin/gladys-neurio-generac-pwrview/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-neurio-generac-pwrview/releases/tag/v1.1.0
