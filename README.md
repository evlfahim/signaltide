# SignalTide

A browser arcade where you steer a signal through static-filled channels to reach the receiver. Deterministic daily seeds, layered interference (noise bands, gusts, fade zones), and a pure TypeScript core make every run feel different without losing replayability.

## Quick start

```sh
npm install
npm run dev      # local dev server (Vite)
npm run build    # typecheck + production build into dist/
npm run preview  # serve the production build
```

Open the printed URL, press Enter/Space to start, and steer with the arrow keys / WASD, mouse, or touch. `P` or `Esc` pauses.

## Testing

```sh
npm test         # vitest unit + smoke tests
npm run typecheck
npm run check    # typecheck + tests + build (CI gate)
```

## How it works

- `src/core/` — pure TypeScript, no DOM. Seeded RNG (`rng.ts`), daily seed utility (`dailySeed.ts`), game model (`game.ts`), interference (`interference.ts`), streaks, persistence, announcements.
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
  SignalTideHost, MemoryAdapter, // from 'signaltide/adapters/host'
} from 'signaltide'

const game = createGame('ST-20261130-A1B2C3') // or dailySeed().seed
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
const host = new SignalTideHost({ seed: 'ST-20261130-A1B2C3', adapter, getInput: () => ({ up: keys.up }) })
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
