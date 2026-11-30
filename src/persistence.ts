/**
 * localStorage persistence (browser-side). Storage is injected so the
 * core stays DOM-free and tests can use an in-memory shim.
 */
import type { StreakState } from './core/streaks'
import { applyResult, EMPTY_STREAK } from './core/streaks'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface LeaderboardEntry {
  name: string
  score: number
  date: string
  won: boolean
}

export interface Progress {
  streak: StreakState
  leaderboard: LeaderboardEntry[]
}

export const STORAGE_KEY = 'signaltide:progress:v1'
export const MAX_LEADERBOARD = 10

export function loadProgress(storage: StorageLike): Progress {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return { streak: { ...EMPTY_STREAK }, leaderboard: [] }
    const parsed = JSON.parse(raw) as Partial<Progress>
    return {
      streak: { ...EMPTY_STREAK, ...(parsed.streak ?? {}) },
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard.slice(0, MAX_LEADERBOARD) : [],
    }
  } catch {
    return { streak: { ...EMPTY_STREAK }, leaderboard: [] }
  }
}

export function saveProgress(storage: StorageLike, progress: Progress): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // Storage full/unavailable: fail silently, game continues.
  }
}

export function recordGameResult(
  storage: StorageLike,
  opts: { won: boolean; score: number; date: string; name?: string },
): Progress {
  const progress = loadProgress(storage)
  progress.streak = applyResult(progress.streak, opts.won, opts.date)
  progress.leaderboard.push({
    name: (opts.name ?? 'Player').slice(0, 16),
    score: Math.max(0, Math.floor(opts.score)),
    date: opts.date,
    won: opts.won,
  })
  progress.leaderboard.sort((a, b) => b.score - a.score)
  progress.leaderboard = progress.leaderboard.slice(0, MAX_LEADERBOARD)
  saveProgress(storage, progress)
  return progress
}

export function clearProgress(storage: StorageLike): void {
  try {
    storage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}
