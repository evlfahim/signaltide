import { describe, it, expect } from 'vitest'
import { createGame } from '../src/core/game'

describe('gameover events', () => {
  it('emits gameover with win bonus on win', () => {
    const g = createGame('signaltide:2026-11-30')
    let events: any[] = []
    for (let i = 0; i < 4000 && g.state.status === 'playing'; i++) {
      const s = g.state.signal
      events = g.step({ up: s.y > g.state.receiver.y, down: s.y < g.state.receiver.y }, 1 / 60)
    }
    const over = events.find((e) => e.type === 'gameover')
    if (g.state.status === 'won') {
      expect(over).toBeDefined()
      expect(over.won).toBe(true)
      expect(over.score).toBe(g.state.score)
      expect(g.state.score).toBeGreaterThanOrEqual(500)
    } else {
      // lost: gameover event should still exist in final step
      expect(over).toBeDefined()
    }
  })
})
