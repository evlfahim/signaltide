/** Daily-seed utility: deterministic per-date seeds and shareable codes. */

export interface DailySeed {
  /** ISO date, e.g. "2026-11-30" */
  date: string
  /** Seed string used by the core, e.g. "signaltide:2026-11-30" */
  seed: string
  /** Short shareable code, e.g. "ST-20261130-A1B2C3" */
  code: string
}

/** Format a Date as YYYY-MM-DD in local time. */
export function formatDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Build the daily seed for a given date (defaults to today). */
export function dailySeed(date: Date = new Date()): DailySeed {
  const d = formatDate(date)
  const seed = `signaltide:${d}`
  // Deterministic short code from the date string (no randomness).
  let h = 0x811c9dc5
  for (let i = 0; i < d.length; i++) {
    h ^= d.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  const code = `ST-${d.replace(/-/g, '')}-${(h >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 6)}`
  return { date: d, seed, code }
}

/** Parse a shareable code back into a date string (best effort). */
export function parseSeedCode(code: string): string | null {
  const m = /^ST-(\d{8})-[0-9A-F]{6}$/.exec(code.trim().toUpperCase())
  if (!m) return null
  const s = m[1]
  const date = `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
  const [y, mo, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, mo - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null
  return date
}

/** Rebuild a DailySeed from a shareable code (best effort). */
export function seedFromCode(code: string): DailySeed | null {
  const date = parseSeedCode(code)
  if (!date) return null
  const seed = `signaltide:${date}`
  return { date, seed, code: code.trim().toUpperCase() }
}
