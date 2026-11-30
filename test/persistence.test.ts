import { describe, it, expect } from 'vitest'
import { loadProgress, recordGameResult, clearProgress, STORAGE_KEY } from '../src/persistence'

function memStorage() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => { m.set(k, v) },
    removeItem: (k: string) => { m.delete(k) },
    _map: m,
  }
}

describe('persistence', () => {
  it('returns empty progress when nothing stored', () => {
    const p = loadProgress(memStorage())
    expect(p.streak.current).toBe(0); expect(p.leaderboard).toEqual([])
  })
  it('records a game and persists streak + leaderboard', () => {
    const st = memStorage()
    const p = recordGameResult(st, { won: true, score: 1234, date: '2026-11-30', name: 'Ada' })
    expect(p.streak.current).toBe(1)
    expect(p.leaderboard[0]).toMatchObject({ name: 'Ada', score: 1234, won: true })
    const reloaded = loadProgress(st)
    expect(reloaded.streak.current).toBe(1)
    expect(reloaded.leaderboard).toHaveLength(1)
  })
  it('sorts leaderboard by score desc and caps at 10', () => {
    const st = memStorage()
    for (let i = 0; i < 12; i++) {
      recordGameResult(st, { won: i % 2 === 0, score: i * 100, date: '2026-11-30' })
    }
    const p = loadProgress(st)
    expect(p.leaderboard).toHaveLength(10)
    for (let i = 1; i < p.leaderboard.length; i++) {
      expect(p.leaderboard[i - 1].score).toBeGreaterThanOrEqual(p.leaderboard[i].score)
    }
  })
  it('clearProgress removes the key', () => {
    const st = memStorage()
    recordGameResult(st, { won: true, score: 10, date: '2026-11-30' })
    clearProgress(st)
    expect(st.getItem(STORAGE_KEY)).toBeNull()
  })
  it('survives corrupt JSON', () => {
    const st = memStorage()
    st.setItem(STORAGE_KEY, '{not json')
    expect(loadProgress(st).leaderboard).toEqual([])
  })
})
