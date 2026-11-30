import { describe, it, expect } from 'vitest'
import {
  createGame, createDailyGame, createGameFromCode, dailySeed,
  announcementFor, WORLD,
} from '../src/core'
import { SignalTideHost, MemoryAdapter } from '../src/adapters/host'

describe('plugin boundary', () => {
  it('exports a DOM-free core API', () => {
    const game = createGame('signaltide:2026-11-30')
    expect(game.state.status).toBe('playing')
    expect(WORLD.width).toBe(1000)
    const events = game.step({ right: true }, 1 / 60)
    expect(Array.isArray(events)).toBe(true)
  })

  it('createDailyGame and createGameFromCode work', () => {
    const g = createDailyGame(new Date(2026, 10, 30))
    expect(g.state.seed).toBe('signaltide:2026-11-30')
    const code = dailySeed(new Date(2026, 10, 30)).code
    const from = createGameFromCode(code)
    expect(from).not.toBeNull()
    expect(from!.seed.date).toBe('2026-11-30')
    expect(createGameFromCode('bogus')).toBeNull()
  })

  it('host adapter drives the game headlessly', () => {
    const adapter = new MemoryAdapter()
    const host = new SignalTideHost({ seed: 'signaltide:2026-11-30', adapter })
    for (let i = 0; i < 600; i++) host.tick(1 / 60, { up: i % 2 === 0 })
    expect(adapter.frames.length).toBeGreaterThan(0)
    expect(adapter.frames[0].state.time).toBeGreaterThan(0)
    // terminal state stops further ticks
    const frames = adapter.frames.length
    host.tick(1 / 60)
    if (host.state.status !== 'playing') expect(adapter.frames.length).toBe(frames)
  })

  it('announcementFor works from the core API', () => {
    expect(announcementFor([{ type: 'hit', obstacle: 0 }])).toBe('Hit!')
  })
})
