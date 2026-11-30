import { describe, it, expect } from 'vitest'
import { applyResult, EMPTY_STREAK, shiftDate } from '../src/core/streaks'

describe('streaks', () => {
  it('starts at 1 on first win', () => {
    const s = applyResult(EMPTY_STREAK, true, '2026-11-30')
    expect(s.current).toBe(1); expect(s.best).toBe(1); expect(s.wins).toBe(1)
  })
  it('increments on consecutive days', () => {
    let s = applyResult(EMPTY_STREAK, true, '2026-11-29')
    s = applyResult(s, true, '2026-11-30')
    expect(s.current).toBe(2); expect(s.best).toBe(2)
  })
  it('resets current on loss but keeps best', () => {
    let s = applyResult(EMPTY_STREAK, true, '2026-11-28')
    s = applyResult(s, true, '2026-11-29')
    s = applyResult(s, false, '2026-11-30')
    expect(s.current).toBe(0); expect(s.best).toBe(2)
  })
  it('does not double-count same-day replay', () => {
    let s = applyResult(EMPTY_STREAK, true, '2026-11-30')
    s = applyResult(s, false, '2026-11-30')
    expect(s.current).toBe(1); expect(s.gamesPlayed).toBe(2)
  })
  it('shiftDate handles month boundaries', () => {
    expect(shiftDate('2026-03-01', -1)).toBe('2026-02-28')
  })
})
