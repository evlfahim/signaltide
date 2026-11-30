# SignalTide

> A browser arcade where you steer a signal through static-filled channels to reach the receiver, with deterministic daily seeds and layered interference that make every run feel different without losing replayability.

Task: SignalTide: browser arcade where you guide a signal through static to reach a receiver; better than generic arcade by adding interference and daily seeds #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic arcade clones that only move a sprite
- CodeSignal-style solution repos that stop at correctness without a playable experience
- Static daily challenges with no interference or persistent identity

## Features
- Deterministic daily seed (date-based) with shareable seed code
- Interference bands, gusts, and fading static that change the path
- Pure core simulation separate from canvas UI
- Keyboard, mouse, and touch controls
- Score, lives, streaks, and local leaderboard
- Pause/resume, game over, and results screen
- Accessible contrast, reduced-motion mode, and responsive layout
- Plugin-ready core API with no DOM dependency

## Stack
TypeScript + Vite + Canvas, Node/Vitest for tests, plain web app with no paid services

## Becoming a plugin
Keep packages/core pure TypeScript (no DOM/canvas); expose SignalTideCore.createGame(seed), step(input), state, and events; wrap it in a browser extension, game shell, or other host by injecting a canvas/renderer adapter.

## Steps
- [x] 1. Scaffold Vite TypeScript app with package.json, vitest, and npm test
- [x] 2. Implement seeded RNG and daily-seed utility with unit tests
- [x] 3. Implement pure core model: signal, receiver, path, obstacles, and update loop
- [x] 4. Add interference system: noise bands, gusts, and fade zones with deterministic tests
- [x] 5. Add scoring, lives, win/loss, streaks, and localStorage persistence
- [ ] 6. Build canvas renderer and keyboard/mouse/touch input
- [ ] 7. Add HUD and screens: start, daily seed, pause, game over, results
- [ ] 8. Add shareable seed code and local leaderboard
- [ ] 9. Add accessibility, reduced motion, responsive layout, and performance pass
- [ ] 10. Extract plugin boundary: export core API and DOM-free adapter
- [ ] 11. Add smoke/e2e tests and a CI check script
- [ ] 12. Write README with how to run, test, and turn SignalTide into a plugin
