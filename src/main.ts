import './style.css'
import { createGame, type Game } from './core/game'
import { dailySeed, seedFromCode } from './core/dailySeed'
import { CanvasRenderer } from './render/renderer'
import { createInput } from './input'
import { loadProgress, recordGameResult } from './persistence'
import { announcementFor } from './core/announce'

type Screen = 'start' | 'playing' | 'paused' | 'over'

const app = document.querySelector<HTMLDivElement>('#app')
if (!app) throw new Error('#app missing')

const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')
let reducedMotion = motionQuery?.matches ?? false
const onMotionChange = (e: MediaQueryListEvent) => { reducedMotion = e.matches }
motionQuery?.addEventListener?.('change', onMotionChange)

app.innerHTML = `
  <a class="skip-link" href="#stage">Skip to game</a>
  <main class="shell">
    <header class="hud">
      <h1>SignalTide</h1>
      <div class="hud-meta">
        <span id="hud-seed" title="Daily seed"></span>
        <span id="hud-score">Score 0</span>
        <span id="hud-lives">Lives 3</span>
      </div>
    </header>
    <div class="stage" id="stage" tabindex="-1">
      <canvas id="game" width="1000" height="600" role="img" aria-label="SignalTide game canvas"></canvas>
      <div class="overlay" id="overlay"></div>
    </div>
    <p class="sr-only" id="sr-status" role="status" aria-live="polite" aria-atomic="true"></p>
    <p class="hint">Arrow keys / WASD to steer · hold pointer to steer · P to pause</p>
  </main>`

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const overlay = document.querySelector<HTMLDivElement>('#overlay')!
const hudSeed = document.querySelector<HTMLSpanElement>('#hud-seed')!
const hudScore = document.querySelector<HTMLSpanElement>('#hud-score')!
const hudLives = document.querySelector<HTMLSpanElement>('#hud-lives')!
const srStatus = document.querySelector<HTMLParagraphElement>('#sr-status')!

let seedInfo = dailySeed()
hudSeed.textContent = seedInfo.code

const storage = window.localStorage
const NAME_KEY = 'signaltide:name'
function loadName(): string {
  try { return (storage.getItem(NAME_KEY) || '').slice(0, 16) } catch { return '' }
}
function saveName(n: string): void {
  try { storage.setItem(NAME_KEY, n.slice(0, 16)) } catch { /* ignore */ }
}
function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}
function leaderboardHtml(): string {
  const p = loadProgress(storage)
  if (p.leaderboard.length === 0) return '<p class="muted">No scores yet — be the first.</p>'
  return `<ol class="leaderboard">${p.leaderboard.map((e, i) => `<li><span>${i + 1}. ${escapeHtml(e.name)}</span><span>${e.score}${e.won ? ' ★' : ''}</span></li>`).join('')}</ol>`
}
function copySeedCode(): void {
  const text = seedInfo.code
  const done = () => {
    const btn = document.querySelector<HTMLButtonElement>('#btn-copy')
    if (btn) { btn.textContent = 'Copied!'; setTimeout(() => { if (btn) btn.textContent = 'Copy code' }, 1200) }
  }
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text))
  } else fallbackCopy(text)
}
function fallbackCopy(text: string): void {
  const ta = document.createElement('textarea')
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'
  document.body.appendChild(ta); ta.select()
  try { document.execCommand('copy') } catch { /* ignore */ }
  ta.remove()
}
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

function announce(msg: string | null): void {
  if (!msg) return
  srStatus.textContent = ''
  // Force re-announcement of identical messages
  requestAnimationFrame(() => { srStatus.textContent = msg })
}

function focusFirstButton(): void {
  const btn = overlay.querySelector<HTMLButtonElement>('button')
  btn?.focus()
}

function renderOverlay(): void {
  if (screen === 'start') {
    overlay.innerHTML = `
      <div class="panel" role="dialog" aria-label="Start screen">
        <h2>SignalTide</h2>
        <p class="seed-line">Daily seed <strong>${seedInfo.code}</strong></p>
        <p class="muted">${seedInfo.date} · ${streakLine()}</p>
        <p class="muted">Steer the signal through static, noise bands, gusts and fade zones to reach the receiver.</p>
        <div class="seed-row">
          <code id="seed-code">${seedInfo.code}</code>
          <button class="btn btn-ghost" id="btn-copy" type="button">Copy code</button>
        </div>
        <form id="code-form" class="code-form">
          <input id="code-input" type="text" placeholder="Try a code, e.g. ST-20261130-A1B2C3" aria-label="Shareable seed code" maxlength="20" />
          <button class="btn btn-ghost" type="submit">Load</button>
        </form>
        <form id="name-form" class="code-form">
          <input id="name-input" type="text" placeholder="Your name (for leaderboard)" aria-label="Your name" maxlength="16" value="${escapeHtml(loadName())}" />
        </form>
        <button class="btn" id="btn-start">Start</button>
        <div class="leaderboard-wrap"><h3>Leaderboard</h3>${leaderboardHtml()}</div>
      </div>`
    document.querySelector<HTMLButtonElement>('#btn-start')!.addEventListener('click', startGame)
    document.querySelector<HTMLButtonElement>('#btn-copy')!.addEventListener('click', copySeedCode)
    document.querySelector<HTMLFormElement>('#code-form')!.addEventListener('submit', (e) => {
      e.preventDefault()
      const input = document.querySelector<HTMLInputElement>('#code-input')!
      const parsed = seedFromCode(input.value)
      if (parsed) {
        seedInfo = parsed
        hudSeed.textContent = parsed.code
        game = createGame(parsed.seed)
        recorded = false
        renderOverlay()
      } else {
        input.setAttribute('aria-invalid', 'true')
        input.placeholder = 'Invalid code — try ST-YYYYMMDD-XXXXXX'
      }
    })
    document.querySelector<HTMLFormElement>('#name-form')!.addEventListener('submit', (e) => {
      e.preventDefault()
      const input = document.querySelector<HTMLInputElement>('#name-input')!
      saveName(input.value.trim() || 'Player')
    })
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
        <div class="leaderboard-wrap"><h3>Leaderboard</h3>${leaderboardHtml()}</div>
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
  if (screen !== 'playing') focusFirstButton()
}

function startGame(): void {
  screen = 'playing'
  renderOverlay()
  announce('Game started')
}
function resumeGame(): void {
  screen = 'playing'
  renderOverlay()
  announce('Game resumed')
}
function pauseGame(): void {
  if (screen !== 'playing') return
  screen = 'paused'
  renderOverlay()
  announce('Paused')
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
  recordGameResult(storage, { won, score: game.state.score, date: seedInfo.date, name: loadName() || 'Player' })
  screen = 'over'
  renderOverlay()
  announce(won ? 'Signal reached the receiver!' : 'Signal lost.')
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
    const msg = announcementFor(events)
    if (msg) announce(msg)
    if (events.some((e) => e.type === 'gameover')) onGameOver()
  }
  renderer.draw(game.state, { reducedMotion })
  if (hudScore.textContent !== `Score ${game.state.score}`) hudScore.textContent = `Score ${game.state.score}`
  if (hudLives.textContent !== `Lives ${game.state.lives}`) hudLives.textContent = `Lives ${game.state.lives}`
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
    motionQuery?.removeEventListener?.('change', onMotionChange)
  })
}
