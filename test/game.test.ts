import { describe, it, expect } from 'vitest'
import { createGame, WORLD } from '../src/core/game'

describe('core game model', () => {
  it('creates a deterministic game from a seed', () => {
    const a = createGame('test:seed')
    const b = createGame('test:seed')
    expect(a.state.obstacles).toEqual(b.state.obstacles)
    expect(a.state.receiver).toEqual(b.state.receiver)
    expect(a.state.signal.y).toBe(b.state.signal.y)
  })

  it('advances time and moves the signal forward', () => {
    const g = createGame('test:seed')
    const x0 = g.state.signal.x
    g.step({}, 0.016)
    expect(g.state.time).toBeCloseTo(0.016)
    expect(g.state.signal.x).toBeGreaterThan(x0)
  })

  it('steers vertically with up/down input', () => {
    const g = createGame('test:seed')
    const y0 = g.state.signal.y
    for (let i = 0; i < 30; i++) g.step({ up: true }, 1 / 60)
    expect(g.state.signal.y).toBeLessThan(y0)
  })

  it('clamps signal to channel walls', () => {
    const g = createGame('test:seed')
    for (let i = 0; i < 200; i++) g.step({ up: true }, 1 / 60)
    expect(g.state.signal.y).toBeGreaterThanOrEqual(WORLD.wall + g.state.signal.r - 0.001)
  })

  it('loses a life on obstacle collision and becomes invulnerable', () => {
    const g = createGame('test:seed')
    // Force an obstacle in front of the signal
    g.state.obstacles = [{ x: g.state.signal.x + 5, y: g.state.signal.y - 20, w: 30, h: 40 }]
    const lives0 = g.state.lives
    const ev = g.step({}, 0.016)
    expect(g.state.lives).toBe(lives0 - 1)
    expect(ev.some((e) => e.type === 'hit')).toBe(true)
    expect(g.state.signal.invuln).toBeGreaterThan(0)
  })

  it('wins when reaching the receiver band', () => {
    const g = createGame('test:seed')
    g.state.obstacles = []
    g.state.signal.x = g.state.receiver.x - 5
    g.state.signal.y = g.state.receiver.y
    g.state.signal.vy = 0
    const ev = g.step({}, 0.016)
    expect(g.state.status).toBe('won')
    expect(ev.some((e) => e.type === 'win')).toBe(true)
  })

  it('loses when lives run out', () => {
    const g = createGame('test:seed')
    g.state.obstacles = [{ x: g.state.signal.x + 5, y: g.state.signal.y - 20, w: 30, h: 40 }]
    g.state.lives = 1
    g.step({}, 0.016)
    expect(g.state.status).toBe('lost')
  })

  it('stops stepping after game over', () => {
    const g = createGame('test:seed')
    g.state.status = 'won'
    const t = g.state.time
    g.step({}, 0.016)
    expect(g.state.time).toBe(t)
  })
})
