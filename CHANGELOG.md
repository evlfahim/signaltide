# Changelog

All notable changes to SignalTide are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-11-30

First playable release.

### Added
- Deterministic daily seed (date-based) with shareable seed codes (`ST-YYYYMMDD-XXXXXX`)
- Pure TypeScript core: signal, receiver, obstacles, update loop, seeded RNG
- Interference system: noise bands, gusts, and fade zones
- Scoring, lives, win/loss, streaks, and local leaderboard (localStorage)
- Canvas renderer with keyboard, mouse, and touch input
- HUD and screens: start, daily seed, pause, game over, results
- Accessibility: skip link, aria-live status region, focus management, `prefers-reduced-motion`, `prefers-contrast: more`, responsive layout
- Plugin boundary: DOM-free core API (`createGame`, `createDailyGame`, `createGameFromCode`, `dailySeed`, `seedFromCode`) and `SignalTideHost`/`HostAdapter`/`MemoryAdapter`
- Smoke/e2e tests and `npm run check` CI gate
