/** Streaks: pure, deterministic streak tracking for daily runs. No DOM. */

export interface StreakState {
  current: number
  best: number
  lastDate: string | null
  gamesPlayed: number
  wins: number
}

export const EMPTY_STREAK: StreakState = {
  current: 0,
  best: 0,
  lastDate: null,
  gamesPlayed: 0,
  wins: 0,
}

/**
 * Apply a finished game result to a streak state.
 * Winning on consecutive calendar days increments the streak;
 * losing resets current to 0 (best is kept). Replaying the same date
 * does not double-count.
 */
export function applyResult(prev: StreakState, won: boolean, date: string): StreakState {
  if (prev.lastDate === date) {
    // Same-day replay: keep streak, but count the game.
    return {
      ...prev,
      gamesPlayed: prev.gamesPlayed + 1,
      wins: prev.wins + (won ? 1 : 0),
    }
  }
  const yesterday = shiftDate(date, -1)
  const continued = prev.lastDate === yesterday
  const current = won ? (continued ? prev.current + 1 : 1) : 0
  return {
    current,
    best: Math.max(prev.best, current),
    lastDate: date,
    gamesPlayed: prev.gamesPlayed + 1,
    wins: prev.wins + (won ? 1 : 0),
  }
}

/** Shift an ISO date string by n days. */
export function shiftDate(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}
