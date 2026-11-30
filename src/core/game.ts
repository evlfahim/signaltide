/** Pure core model: signal, receiver, path, obstacles, update loop. No DOM. */
import { createRng, range, int } from './rng'
import { WORLD } from './constants'
import { buildInterference, noiseForce, inZone, type Interference } from './interference'

export { WORLD }

export interface Obstacle {
  x: number
  y: number
  w: number
  h: number
}

export interface Signal {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  invuln: number // seconds of invulnerability remaining
}

export interface Receiver {
  x: number
  y: number // center
  h: number // vertical extent
}

export type GameStatus = 'playing' | 'won' | 'lost'

export type GameEvent =
  | { type: 'hit'; obstacle: number }
  | { type: 'win' }
  | { type: 'lose' }
  | { type: 'life'; lives: number }
  | { type: 'gameover'; won: boolean; score: number }

export interface GameState {
  seed: string
  time: number
  status: GameStatus
  signal: Signal
  receiver: Receiver
  obstacles: Obstacle[]
  interference: Interference
  lives: number
  score: number
  events: GameEvent[]
}

export interface Input {
  up?: boolean
  down?: boolean
  left?: boolean
  right?: boolean
}

export interface Game {
  state: GameState
  step: (input: Input, dt: number) => GameEvent[]
}

const SIGNAL_SPEED = 170 // px/s forward
const VERT_ACCEL = 1400
const VERT_MAX = 320
const SIGNAL_R = 10
const START_LIVES = 3
const MAX_DT = 1 / 30

function buildObstacles(seed: string): Obstacle[] {
  const rng = createRng(`${seed}:obstacles`)
  const obstacles: Obstacle[] = []
  const count = int(rng, 6, 9)
  const minX = 260
  const maxX = WORLD.width - 220
  for (let i = 0; i < count; i++) {
    const w = range(rng, 40, 90)
    const h = range(rng, 50, 130)
    const x = range(rng, minX, maxX)
    const y = range(rng, WORLD.wall + 20, WORLD.height - WORLD.wall - 20 - h)
    obstacles.push({ x, y, w, h })
  }
  // Ensure a clear vertical corridor near the start.
  return obstacles.filter((o) => o.x > 220)
}

export function createGame(seed: string): Game {
  const rng = createRng(`${seed}:receiver`)
  const interference = buildInterference(seed)
  const receiverH = range(rng, 90, 150)
  const receiverY = range(rng, WORLD.wall + receiverH / 2 + 10, WORLD.height - WORLD.wall - receiverH / 2 - 10)

  const state: GameState = {
    seed,
    time: 0,
    status: 'playing',
    signal: {
      x: 60,
      y: WORLD.height / 2,
      vx: SIGNAL_SPEED,
      vy: 0,
      r: SIGNAL_R,
      invuln: 0,
    },
    receiver: { x: WORLD.width - 70, y: receiverY, h: receiverH },
    obstacles: buildObstacles(seed),
    interference,
    lives: START_LIVES,
    score: 0,
    events: [],
  }

  function step(input: Input, dt: number): GameEvent[] {
    state.events = []
    if (state.status !== 'playing') return state.events
    const stepDt = Math.min(Math.max(dt, 0), MAX_DT)
    state.time += stepDt

    const s = state.signal
    // Vertical steering
    if (input.up) s.vy -= VERT_ACCEL * stepDt
    if (input.down) s.vy += VERT_ACCEL * stepDt
    if (!input.up && !input.down) s.vy *= Math.max(0, 1 - 6 * stepDt) // damping
    s.vy = Math.max(-VERT_MAX, Math.min(VERT_MAX, s.vy))

    // Horizontal: auto-forward, player can nudge
    const fwd = input.right ? 1.35 : input.left ? 0.55 : 1
    // Gusts modify forward speed inside their zone
    let gustMult = 1
    for (const g of state.interference.gusts) {
      if (inZone(s.x, g)) gustMult += g.force
    }
    s.vx = SIGNAL_SPEED * fwd * Math.max(0.3, gustMult)

    // Noise bands add vertical jitter
    for (const band of state.interference.noiseBands) {
      if (inZone(s.x, band)) s.vy += noiseForce(band, state.time) * stepDt
    }

    s.y += s.vy * stepDt
    s.x += s.vx * stepDt

    // Channel walls
    const top = WORLD.wall + s.r
    const bottom = WORLD.height - WORLD.wall - s.r
    if (s.y < top) { s.y = top; s.vy = Math.max(0, s.vy) }
    if (s.y > bottom) { s.y = bottom; s.vy = Math.min(0, s.vy) }

    if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - stepDt)

    // Obstacle collisions (circle vs rect)
    for (let i = 0; i < state.obstacles.length; i++) {
      const o = state.obstacles[i]
      const cx = Math.max(o.x, Math.min(s.x, o.x + o.w))
      const cy = Math.max(o.y, Math.min(s.y, o.y + o.h))
      const dx = s.x - cx
      const dy = s.y - cy
      if (dx * dx + dy * dy < s.r * s.r) {
        if (s.invuln <= 0) {
          state.lives -= 1
          s.invuln = 1.2
          s.vy = (s.y < o.y + o.h / 2 ? -1 : 1) * VERT_MAX * 0.7
          state.events.push({ type: 'hit', obstacle: i }, { type: 'life', lives: state.lives })
          if (state.lives <= 0) {
            state.status = 'lost'
            state.events.push({ type: 'lose' }, { type: 'gameover', won: false, score: state.score })
          }
        }
        break
      }
    }

    // Fade zones reduce score gain (signal weakens)
    let fade = 1
    for (const z of state.interference.fadeZones) {
      if (inZone(s.x, z)) fade = 0.4
    }
    // Score: distance travelled, reduced in fade zones
    state.score = Math.max(state.score, Math.floor(s.x * fade))

    // Win: reach receiver
    if (state.status === 'playing' && s.x + s.r >= state.receiver.x) {
      const ry = state.receiver
      if (Math.abs(s.y - ry.y) <= ry.h / 2 + s.r) {
        state.status = 'won'
        state.score += 500 // win bonus
        state.events.push({ type: 'win' }, { type: 'gameover', won: true, score: state.score })
      } else {
        // Missed the receiver band: bounce back and lose a life
        s.x = ry.x - 60
        s.vy = (s.y < ry.y ? -1 : 1) * VERT_MAX * 0.6
        if (s.invuln <= 0) {
          state.lives -= 1
          s.invuln = 1.2
          state.events.push({ type: 'life', lives: state.lives })
          if (state.lives <= 0) {
            state.status = 'lost'
            state.events.push({ type: 'lose' }, { type: 'gameover', won: false, score: state.score })
          }
        }
      }
    }

    return state.events
  }

  return { state, step }
}
