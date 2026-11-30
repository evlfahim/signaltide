import { describe, it, expect } from 'vitest'
import { dailySeed, seedFromCode, parseSeedCode } from '../src/core/dailySeed'

describe('seedFromCode', () => {
  it('round-trips a daily code', () => {
    const d = new Date(2026, 10, 30)
    const info = dailySeed(d)
    const back = seedFromCode(info.code)
    expect(back).not.toBeNull()
    expect(back!.date).toBe('2026-11-30')
    expect(back!.seed).toBe('signaltide:2026-11-30')
    expect(back!.code).toBe(info.code)
  })
  it('is case-insensitive and trims', () => {
    const info = dailySeed(new Date(2026, 0, 1))
    expect(seedFromCode(`  ${info.code.toLowerCase()}  `)?.date).toBe('2026-01-01')
  })
  it('rejects malformed codes', () => {
    expect(seedFromCode('nope')).toBeNull()
    expect(seedFromCode('ST-20261301-ABCDEF')).toBeNull() // invalid month/day? date parse is best-effort
  })
  it('parseSeedCode returns null for bad input', () => {
    expect(parseSeedCode('')).toBeNull()
  })
})
