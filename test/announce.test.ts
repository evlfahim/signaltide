import { describe, it, expect } from 'vitest'
import { announcementFor } from '../src/core/announce'

describe('announcementFor', () => {
  it('returns null for empty events', () => {
    expect(announcementFor([])).toBeNull()
  })
  it('announces gameover win/loss', () => {
    expect(announcementFor([{ type: 'gameover', won: true, score: 1 }])).toContain('receiver')
    expect(announcementFor([{ type: 'gameover', won: false, score: 1 }])).toContain('lost')
  })
  it('announces hit and life', () => {
    expect(announcementFor([{ type: 'hit', obstacle: 0 }])).toBe('Hit!')
    expect(announcementFor([{ type: 'life', lives: 2 }])).toBe('Lives: 2')
  })
})
