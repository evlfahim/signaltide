import './style.css'
import { createGame, type Game } from './core/game'
import { dailySeed } from './core/dailySeed'
import { CanvasRenderer } from './render/renderer'
import { createInput } from './input'
import { loadProgress, recordGameResult } from './persistence'

type Screen = 'start' | 'playing' | 'paused' | 'over'

const app = document.querySelector<HTMLDivElement>('#app')
if (!app) throw new Error('#app missing')

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

app.innerHTML = `
  <main class="shell">
    <header class="hud">
      <h1>SignalTide</h1>
      <div class="hud-meta">
        <span id="hud-seed" title="Daily seed"></span>
        <span id="hud-score">Score 0</span>
        <span id="hud-lives">Lives 3</span>
      </div>
    </header>
    <div class="stage">
      <canvas id="game" width="1000" height="600" aria-label="SignalTide game canvas"></canvas>
      <div class="overlay" id="overlay"></div>
    </div>
    <p class="hint">Arrow keys / WASD to steer · hold pointer to steer · P to pause</p>
  </main>`

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const overlay = document.querySelector<HTMLDivElement>('#overlay')!
const hudSeed = document.querySelector<HTMLSpanElement>('#hud-seed')!
const hudScore = document.querySelector<HTMLSpanElement>('#hud-score')!
const hudLives = document.querySelector<HTMLSpanElement>('#hud-lives')!

const seedInfo = dailySeed()
hudSeed.textContent = seedInfo.code

const storage = window.localStorage
const renderer = new CanvasRenderer(canvas)
const inputHandle = createInput(canvas)

let game: Game = createGame(seedInfo.seed)
let screen: Screen = 'start'
let last = performance.now()
let raf = 0
let recorded = false

function streakLine(): string {
  const p = loadProgress(storage)
  return `Streak ${p.streak.current} · Best ${p.streak.best}`
}

function renderOverlay(): void {
  if (screen === 'start') {
    overlay.innerHTML = `
      <div class="panel" role="dialog" aria-label="Start screen">
        <h2>SignalTide</h2>
        <p class="seed-line">Daily seed <strong>${seedInfo.code}</strong></p>
        <p class="muted">${seedInfo.date} · ${streakLine()}</p>
        <p class="muted">Steer the signal through static, noise bands, gusts and fade zones to reach the receiver.</p>
        <button class="btn" id="btn-start">Start</button>
      </div>`
    document.querySelector<HTMLButtonElement>('#btn-start')!.addEventListener('click', startGame)
    overlay.classList.remove('hidden')
  } else if (screen === 'paused') {
    overlay.innerHTML = `
      <div class="panel" role="dialog" aria-label="Paused">
        <h2>Paused</h2>
        <button class="btn" id="btn-resume">Resume</button>
        <button class="btn btn-ghost" id="btn-restart">Restart</button>
      </div>`
    document.querySelector<HTMLButtonElement>('#btn-resume')!.addEventListener('click', resumeGame)
    document.querySelector<HTMLButtonElement>('#btn-restart')!.addEventListener('click', restartGame)
    overlay.classList.remove('hidden')
  } else if (screen === 'over') {
    const won = game.state.status === 'won'
    overlay.innerHTML = `
      <div class="panel" role="dialog" aria-label="Results">
        <h2>${won ? 'Signal Reached!' : 'Signal Lost'}</h2>
        <p class="score-big">${game.state.score}</p>
        <p class="muted">${won ? 'Win' : 'Loss'} · ${streakLine()}</p>
        <button class="btn" id="btn-again">Play again</button>
        <button class="btn btn-ghost" id="btn-menu">Menu</button>
      </div>`
    document.querySelector<HTMLButtonElement>('#btn-again')!.addEventListener('click', restartGame)
    document.querySelector<HTMLButtonElement>('#btn-menu')!.addEventListener('click', () => { screen = 'start'; renderOverlay() })
    overlay.classList.remove('hidden')
  } else {
    overlay.classList.add('hidden')
    overlay.innerHTML = ''
  }
}

function startGame(): void {
  screen = 'playing'
  renderOverlay()
}
function resumeGame(): void {
  screen = 'playing'
  renderOverlay()
}
function pauseGame(): void {
  if (screen !== 'playing') return
  screen = 'paused'
  renderOverlay()
}
function restartGame(): void {
  game = createGame(seedInfo.seed)
  recorded = false
  screen = 'playing'
  renderOverlay()
}

function onGameOver(): void {
  if (recorded) return
  recorded = true
  const won = game.state.status === 'won'
  recordGameResult(storage, { won, score: game.state.score, date: seedInfo.date })
  screen = 'over'
  renderOverlay()
}

const onKey = (e: KeyboardEvent) => {
  const k = e.key.toLowerCase()
  if (k === 'p' || k === 'escape') {
    if (screen === 'playing') pauseGame()
    else if (screen === 'paused') resumeGame()
  } else if (k === 'enter' || k === ' ') {
    if (screen === 'start') startGame()
    else if (screen === 'over') restartGame()
  }
}
window.addEventListener('keydown', onKey)

function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.1)
  last = now
  if (screen === 'playing' && game.state.status === 'playing') {
    const input = { ...inputHandle.input }
    const ptr = inputHandle.getPointer()
    if (ptr) {
      const dy = ptr.y - game.state.signal.y
      input.up = dy < -8
      input.down = dy > 8
    }
    const events = game.step(input, dt)
    if (events.some((e) => e.type === 'gameover')) onGameOver()
  }
  renderer.draw(game.state, { reducedMotion })
  hudScore.textContent = `Score ${game.state.score}`
  hudLives.textContent = `Lives ${game.state.lives}`
  raf = requestAnimationFrame(frame)
}
raf = requestAnimationFrame(frame)

window.addEventListener('resize', () => renderer.resize())
renderOverlay()

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cancelAnimationFrame(raf)
    inputHandle.dispose()
    window.removeEventListener('keydown', onKey)
  })
}
