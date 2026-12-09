# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Migrate `api` unit and integration tests from Jest to Vitest 5 (`unplugin-swc` + `@vitest/coverage-v8`), remove redundant ESLint/Prettier tooling in favor of root Biome, and upgrade `api` compilation to native TypeScript 7 (`tsc`).
- Show both file offers, the current step and the next available action in a dark, terminal-inspired workspace with phosphor green actions and amber markers for incoming files.
- Require a partial preview in the interface before accepting. Bind the decision to the displayed file versions, clear both acceptances on replacement and keep unlocked originals available.
- Move session details and the confirmed end-exchange action into session options.

## [v1.8.3] - 2026-11-26

### Changed

- Scope static tracker to production domain and enable Do Not Track

## [v1.8.1] - 2026-11-23

### Changed

- Build and publish lazarus-exchange-api and lazarus-exchange-ui to GHCR

## [v1.8.0] - 2026-11-19

### Added

- Add file policy validation and improve session token handling

### Changed

- Add coverage threshold configuration
- Add comprehensive tests for api rate limit service

## [v1.7.5] - 2026-11-15

### Changed

- Update devDependencies concurrently and serve
- Remove renovate PR notification stage
- Configure npm registry and update CI pipeline

## [v1.7.4] - 2026-11-13

### Changed

- Add renovate configuration file

## [v1.7.3] - 2026-09-23

### Changed

- Update test suite for terminal UI and add missing scenarios

## [v1.7.2] - 2026-09-20

### Changed

- Restructure html layout and improve css styling

## [v1.7.1] - 2026-09-19

### Changed

- Add Jenkinsfile for CI pipeline

## [v1.7.0] - 2026-09-12

### Added

- Modernize UX with drag & drop, upload progress, stepper & sha256 view
- Add real-time event stream for instant state synchronization
- Implement storage driver abstraction with local disk provider
- Implement fair-exchange state machine, anti-scam grace period & sha256 checksums

### Changed

- Setup playwright with multi-user exchange scenarios

### Fixed

- Handle revoked epochs and improve error responses

## [v1.6.0] - 2026-05-02

### Added

- Implement ESLint rules and adjust file policies for better code quality

### Changed

- Refactored API logger to use a more structured approach for logging

## [v1.5.0] - 2026-04-20

### Added

- Add tests for ExchangeController and add helper functions to mock response objects in Jest

## [v1.4.0] - 2026-04-19

### Added

- Add decodeUtf8Text utility function and use it in exchange-file-policy.service.ts and exchange-preview.service.ts

## [v1.3.0] - 2026-04-19

### Added

- Implement two-party sessions with automatic URL identification and session-scoped auth token

## [v1.2.0] - 2026-04-19

### Added

- Update dependencies in api/package-lock.json and package.json

## [v1.1.1] - 2026-04-19

### Changed

- Refactor health service to use supabase storage check

## [v1.1.0] - 2026-04-19

### Added

- Implement local dev query parameter for UI and API

## [v1.0.2] - 2026-04-18

### Changed

- Refactoring Docker configurations and UI routing

## [v1.0.1] - 2026-04-17

### Changed

- Update healthcheck command in docker-compose.yml

## [v1.0.0] - 2026-04-17

### Added

- Add health route to make sure supabase isn't pause
- Files are now blur in preview + rework css
- Add new toast for button actions
- Jwt tokens rework & auth
- Add friendly errors for front
- Separate UI (Netlify) and API (Railway) + CORS + local dev setup
- Add responsive + fix some bugs on sharing files

### Changed

- Refacto script.js & split into multiples files
- Add health & setup for railway
- Setup & config supabase
- Feat(ui) rework ui/ux

### Fixed

- Dedicate jwt + rate limit per IP/route + quota
- Proxy /exchange to railway
- Remove serveStatic /ui for railway

## [v0.1.0] - 2025-07-07

### Added

- Initial project commit with backend and quick UI
