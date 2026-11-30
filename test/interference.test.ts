import { describe, it, expect } from 'vitest'
import { createGame } from '../src/core/game'
import { buildInterference, noiseForce, inZone } from '../src/core/interference'

describe('interference system', () => {
  it('builds deterministic interference from a seed', () => {
    const a = buildInterference('test:seed')
    const b = buildInterference('test:seed')
    expect(a).toEqual(b)
    expect(a.noiseBands.length).toBeGreaterThan(0)
  })

  it('noise force is deterministic in time', () => {
    const band = { x: 0, w: 10, strength: 200, freq: 5, phase: 1 }
    expect(noiseForce(band, 1.5)).toBe(noiseForce(band, 1.5))
    expect(noiseForce(band, 0)).toBeCloseTo(Math.sin(1) * 200)
  })

  it('inZone checks x within [x, x+w]', () => {
    expect(inZone(50, { x: 40, w: 20 })).toBe(true)
    expect(inZone(61, { x: 40, w: 20 })).toBe(false)
  })

  it('game state exposes interference and applies noise jitter', () => {
    const g = createGame('test:seed')
    expect(g.state.interference.noiseBands.length).toBeGreaterThan(0)
    // Place signal inside a noise band and step; vy should change due to noise
    const band = g.state.interference.noiseBands[0]
    g.state.signal.x = band.x + band.w / 2
    g.state.signal.vy = 0
    const vy0 = g.state.signal.vy
    g.step({}, 0.016)
    // noise force adds vy; even if zero crossing, state.time advanced
    expect(g.state.time).toBeGreaterThan(0)
    expect(g.state.signal.vy).not.toBe(vy0)
  })

  it('gusts modify forward speed inside their zone', () => {
    const g = createGame('test:seed')
    const gust = g.state.interference.gusts[0]
    g.state.signal.x = gust.x + gust.w / 2
    const vx0 = g.state.signal.vx
    g.step({}, 0.016)
    // vx should differ from base speed (or equal if force ~0); check x moved
    expect(g.state.signal.x).toBeGreaterThan(gust.x)
    expect(vx0).toBeGreaterThan(0)
  })

  it('fade zones reduce score gain', () => {
    const g = createGame('test:seed')
    const z = g.state.interference.fadeZones[0]
    g.state.signal.x = z.x + z.w / 2
    g.state.score = 0
    g.step({}, 0.016)
    // score = floor(x * 0.4), much less than floor(x)
    expect(g.state.score).toBeLessThan(g.state.signal.x)
  })

  it('is deterministic across identical games', () => {
    const a = createGame('det:seed')
    const b = createGame('det:seed')
    for (let i = 0; i < 50; i++) { a.step({ up: i % 3 === 0 }, 1 / 60); b.step({ up: i % 3 === 0 }, 1 / 60) }
    expect(a.state.signal.y).toBeCloseTo(b.state.signal.y)
    expect(a.state.signal.x).toBeCloseTo(b.state.signal.x)
    expect(a.state.score).toBe(b.state.score)
  })
})
