/**
 * SignalTide core API — the plugin boundary.
 * Everything exported here is pure TypeScript with no DOM dependency.
 * Hosts (browser app, extension, game shell) import from this module.
 */
import { dailySeed, seedFromCode } from './dailySeed'
import { createGame } from './game'

export { WORLD } from './constants'
export { createRng, hashSeed, mulberry32, range, int, pick, type Rng } from './rng'
export {
  buildInterference,
  inZone,
  noiseForce,
  type Interference,
  type NoiseBand,
  type Gust,
  type FadeZone,
} from './interference'
export {
  createGame,
  type Game,
  type GameState,
  type GameEvent,
  type GameStatus,
  type Input,
  type Obstacle,
  type Signal,
  type Receiver,
} from './game'
export {
  formatDate,
  dailySeed,
  parseSeedCode,
  seedFromCode,
  type DailySeed,
} from './dailySeed'
export {
  applyResult,
  shiftDate,
  EMPTY_STREAK,
  type StreakState,
} from './streaks'
export { announcementFor } from './announce'
export {
  loadProgress,
  saveProgress,
  recordGameResult,
  clearProgress,
  STORAGE_KEY,
  MAX_LEADERBOARD,
  type StorageLike,
  type LeaderboardEntry,
  type Progress,
} from '../persistence'

/** Convenience: create a game from today's daily seed. */
export function createDailyGame(date?: Date) {
  const { seed } = dailySeed(date)
  return createGame(seed)
}

/** Convenience: create a game from a shareable seed code. */
export function createGameFromCode(code: string) {
  const ds = seedFromCode(code)
  if (!ds) return null
  return { game: createGame(ds.seed), seed: ds }
}
