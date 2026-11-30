import './style.css'
import { createGame } from './core/game'
import { dailySeed } from './core/dailySeed'
import { CanvasRenderer } from './render/renderer'
import { createInput } from './input'

const app = document.querySelector<HTMLDivElement>('#app')
if (!app) throw new Error('#app missing')

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

app.innerHTML = `
  <main class="shell">
    <header class="hud">
      <h1>SignalTide</h1>
      <div class="hud-meta">
        <span id="hud-seed"></span>
        <span id="hud-score">Score 0</span>
        <span id="hud-lives">Lives 3</span>
      </div>
    </header>
    <div class="stage">
      <canvas id="game" width="1000" height="600" aria-label="SignalTide game canvas"></canvas>
    </div>
    <p class="hint">Arrow keys / WASD to steer · hold pointer to steer · P to pause</p>
  </main>`

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const seedInfo = dailySeed()
const hudSeed = document.querySelector<HTMLSpanElement>('#hud-seed')!
const hudScore = document.querySelector<HTMLSpanElement>('#hud-score')!
const hudLives = document.querySelector<HTMLSpanElement>('#hud-lives')!
hudSeed.textContent = seedInfo.code

const game = createGame(seedInfo.seed)
const renderer = new CanvasRenderer(canvas)
const inputHandle = createInput(canvas)

let paused = false
let last = performance.now()
let raf = 0

const onKey = (e: KeyboardEvent) => {
  if (e.key.toLowerCase() === 'p') paused = !paused
}
window.addEventListener('keydown', onKey)

function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.1)
  last = now
  if (!paused && game.state.status === 'playing') {
    const input = { ...inputHandle.input }
    const ptr = inputHandle.getPointer()
    if (ptr) {
      const dy = ptr.y - game.state.signal.y
      input.up = dy < -8
      input.down = dy > 8
    }
    game.step(input, dt)
  }
  renderer.draw(game.state, { reducedMotion })
  hudScore.textContent = `Score ${game.state.score}`
  hudLives.textContent = `Lives ${game.state.lives}`
  raf = requestAnimationFrame(frame)
}
raf = requestAnimationFrame(frame)

window.addEventListener('resize', () => renderer.resize())

// Cleanup hook for HMR
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cancelAnimationFrame(raf)
    inputHandle.dispose()
    window.removeEventListener('keydown', onKey)
  })
}
