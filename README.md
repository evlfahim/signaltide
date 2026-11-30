# SignalTide

Steer a signal through static-filled channels to reach the receiver — a deterministic browser arcade with daily seeds and layered interference.

## Why SignalTide?

| Alternative | Why SignalTide is better |
| --- | --- |
| Generic arcade clones that only move a sprite | Layered interference (noise bands, gusts, fade zones) changes the path every run, not just the sprite |
| CodeSignal-style solution repos that stop at correctness | A playable experience: HUD, screens, streaks, leaderboard, accessibility — not just a passing test |
| Static daily challenges with no interference or persistent identity | Date-seeded daily runs with shareable codes, plus persistent streaks and a local leaderboard |

## Features

- Deterministic daily seed (date-based) with a shareable code (`ST-YYYYMMDD-XXXXXX`)
- Interference: noise bands, gusts, and fade zones that bend the signal and change scoring
- Pure TypeScript core (no DOM) separate from the canvas UI
- Keyboard, mouse, and touch controls
- Score, lives, streaks, and a local leaderboard (localStorage)
- Pause/resume, game over, and results screens
- Accessible contrast, reduced-motion mode, and responsive layout
- Plugin-ready core API with no DOM dependency

## Install & run

```sh
npm install
npm run dev      # local dev server (Vite)
npm run build    # typecheck + production build into dist/
npm run preview  # serve the production build
```

Open the printed URL, press Enter/Space to start, and steer with the arrow keys / WASD, mouse, or touch. `P` or `Esc` pauses.

## Tests

```sh
npm test         # vitest unit + smoke tests
npm run typecheck
npm run check    # typecheck + tests + build (CI gate)
```

## How it works

- `src/core/` — pure TypeScript, no DOM: seeded RNG, daily-seed utility, game model, interference, streaks, persistence, announcements.
- `src/adapters/host.ts` — DOM-free `SignalTideHost` + `HostAdapter` interface + `MemoryAdapter` for headless hosts.
- `src/render/renderer.ts`, `src/input.ts`, `src/main.ts` — browser canvas renderer, input, and app wiring.
- `test/` — unit tests and smoke/e2e tests.

## Daily seeds & shareable codes

Each day produces a deterministic seed from the date. The start screen shows a shareable code like `ST-20261130-A1B2C3`; paste any code into the start screen to replay that exact run. Scores, streaks, and a local leaderboard persist in `localStorage`.

## Accessibility & performance

Skip link, aria-live status region, focus management on overlays, `prefers-reduced-motion` and `prefers-contrast: more` support, responsive layout, and throttled HUD updates.

## Turning SignalTide into a plugin

The core is DOM-free and exported from the package root:

```ts
import {
  createGame, createDailyGame, createGameFromCode,
  dailySeed, seedFromCode,
} from 'signaltide'

const game = createGame('signaltide:2026-11-30') // or dailySeed().seed
const events = game.step({ up: true }, 1 / 60)
console.log(game.state.score, game.state.status)
```

For a full host, implement `HostAdapter` (`render(state, events)` and optional `onGameOver(state)`) and drive `SignalTideHost` from your own rAF/interval/timer:

```ts
import { SignalTideHost, type HostAdapter } from 'signaltide/adapters/host'

const adapter: HostAdapter = {
  render(state, events) { /* draw state.signal, state.receiver, ... */ },
  onGameOver(state) { /* show results */ },
}
const host = new SignalTideHost({ seed: 'signaltide:2026-11-30', adapter, getInput: () => ({ up: keys.up }) })
// in your loop: host.tick(dt)
```

To embed in a browser extension, game shell, or other host:

1. Import the core API (`signaltide` / `signaltide/core`) — no DOM required.
2. Provide a renderer adapter (canvas, DOM, native, etc.).
3. Feed input each frame via `getInput` or `host.tick(dt, input)`.
4. Persist progress with `loadProgress`/`saveProgress`/`recordGameResult` (inject your own `StorageLike`).

## Project layout

```
src/core/        pure game logic (plugin boundary)
src/adapters/    DOM-free host adapter
src/render/      canvas renderer
src/input.ts     keyboard/mouse/touch input
src/main.ts      app wiring, HUD, screens
src/persistence.ts  localStorage progress
test/            unit + smoke tests
scripts/check.sh CI gate
```
