/** Pure helper: turn game events into a short screen-reader announcement. */
import type { GameEvent } from './game'

export function announcementFor(events: GameEvent[]): string | null {
  for (const e of events) {
    if (e.type === 'gameover') return e.won ? 'Signal reached the receiver!' : 'Signal lost.'
    if (e.type === 'hit') return 'Hit!'
    if (e.type === 'life') return `Lives: ${e.lives}`
  }
  return null
}
