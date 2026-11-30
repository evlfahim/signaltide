import { describe, it, expect } from 'vitest'
import { hashSeed, mulberry32, createRng, range, int, pick } from '../src/core/rng'
import { dailySeed, formatDate, parseSeedCode } from '../src/core/dailySeed'

describe('rng', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng('signaltide:2026-11-30')
    const b = createRng('signaltide:2026-11-30')
    for (let i = 0; i < 100; i++) expect(a()).toBe(b())
  })
  it('differs across seeds', () => {
    const a = createRng('a')
    const b = createRng('b')
    const seqA = Array.from({ length: 10 }, () => a())
    const seqB = Array.from({ length: 10 }, () => b())
    expect(seqA).not.toEqual(seqB)
  })
  it('produces values in [0,1)', () => {
    const rng = createRng('range-check')
    for (let i = 0; i < 1000; i++) {
      const v = rng()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
  it('hashSeed is stable and 32-bit', () => {
    expect(hashSeed('signaltide:2026-11-30')).toBe(hashSeed('signaltide:2026-11-30'))
    expect(hashSeed('x')).toBeGreaterThanOrEqual(0)
    expect(hashSeed('x')).toBeLessThan(2 ** 32)
  })
  it('mulberry32 matches known first value', () => {
    const rng = mulberry32(0)
    expect(rng()).toBeCloseTo(0.26642920868471265, 10)
  })
  it('range/int/pick stay in bounds', () => {
    const rng = createRng('bounds')
    for (let i = 0; i < 200; i++) {
      const r = range(rng, 5, 10)
      expect(r).toBeGreaterThanOrEqual(5); expect(r).toBeLessThan(10)
      const n = int(rng, 1, 6)
      expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(6); expect(Number.isInteger(n)).toBe(true)
      expect(['a','b','c']).toContain(pick(rng, ['a','b','c']))
    }
  })
})

describe('dailySeed', () => {
  it('formats dates as YYYY-MM-DD', () => {
    expect(formatDate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
  it('is deterministic per date', () => {
    const d = new Date(2026, 10, 30)
    const a = dailySeed(d), b = dailySeed(d)
    expect(a).toEqual(b)
    expect(a.seed).toBe('signaltide:2026-11-30')
    expect(a.code).toMatch(/^ST-20261130-[0-9A-F]{6}$/)
  })
  it('differs across dates', () => {
    expect(dailySeed(new Date(2026, 10, 30)).code).not.toBe(dailySeed(new Date(2026, 10, 31)).code)
  })
  it('parses its own code back to the date', () => {
    const d = new Date(2026, 10, 30)
    expect(parseSeedCode(dailySeed(d).code)).toBe('2026-11-30')
  })
  it('rejects malformed codes', () => {
    expect(parseSeedCode('nope')).toBeNull()
    expect(parseSeedCode('ST-20261130-ZZZZZZ')).toBeNull()
  })
})
