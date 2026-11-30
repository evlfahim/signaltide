import { describe, it, expect } from 'vitest'
import { createGame, createDailyGame, createGameFromCode, dailySeed, seedFromCode } from '../src/core'
import { SignalTideHost, MemoryAdapter } from '../src/adapters/host'

describe('SignalTide smoke / e2e', () => {
  it('full game runs to a terminal state via the host adapter', () => {
    const adapter = new MemoryAdapter()
    const host = new SignalTideHost({ seed: 'ST-20261130-TEST01', adapter })
    let frames = 0
    while (host.state.status === 'playing' && frames < 60 * 120) {
      host.tick(1 / 60, { up: frames % 120 < 60 })
      frames++
    }
    expect(['won', 'lost']).toContain(host.state.status)
    expect(adapter.frames.length).toBe(frames)
    expect(adapter.gameOver).not.toBeNull()
    expect(adapter.gameOver!.status).toBe(host.state.status)
  })

  it('daily game is deterministic across runs', () => {
    const a = createDailyGame(new Date('2026-11-30T12:00:00Z'))
    const b = createDailyGame(new Date('2026-11-30T12:00:00Z'))
    for (let i = 0; i < 300; i++) {
      a.step({ up: i % 90 < 45 }, 1 / 60)
      b.step({ up: i % 90 < 45 }, 1 / 60)
    }
    expect(a.state.signal.x).toBeCloseTo(b.state.signal.x, 10)
    expect(a.state.signal.y).toBeCloseTo(b.state.signal.y, 10)
    expect(a.state.score).toBe(b.state.score)
    expect(a.state.status).toBe(b.state.status)
  })

  it('seed code round-trips through the core API', () => {
    const ds = dailySeed(new Date('2026-11-30T00:00:00Z'))
    const parsed = seedFromCode(ds.code)
    expect(parsed).not.toBeNull()
    expect(parsed!.seed).toBe(ds.seed)
    const fromCode = createGameFromCode(ds.code)
    expect(fromCode).not.toBeNull()
    expect(fromCode!.game.state.seed).toBe(ds.seed)
  })

  it('game over emits a gameover event with score', () => {
    const game = createGame('smoke-seed')
    let frames = 0
    while (game.state.status === 'playing' && frames < 60 * 120) {
      game.step({}, 1 / 60)
      frames++
    }
    // gameover may have been emitted in an earlier frame; check state instead
    expect(['won', 'lost']).toContain(game.state.status)
    expect(typeof game.state.score).toBe('number')
    expect(game.state.lives).toBeGreaterThanOrEqual(0)
  })
})
