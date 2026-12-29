import { describe, it, expect } from 'vitest'
import { loadStats, recordGame, emptyStats } from './stats'

describe('stats', () => {
  it('starts empty and survives corrupted JSON', () => {
    window.localStorage.setItem('stats-v1', '{not json')
    expect(loadStats()).toEqual(emptyStats())
  })

  it('fills fields missing from older saved data', () => {
    window.localStorage.setItem('stats-v1', JSON.stringify({ ai: { easy: { played: 2, wins: 2 } } }))
    const stats = loadStats()
    expect(stats.ai.easy).toMatchObject({ played: 2, wins: 2, losses: 0, streak: 0 })
    expect(stats.ai.hard.played).toBe(0)
  })

  it('tracks streaks and the fastest win', () => {
    recordGame({ mode: 'ai', difficulty: 'hard', outcome: 'win', durationMs: 90_000.4 })
    recordGame({ mode: 'ai', difficulty: 'hard', outcome: 'win', durationMs: 60_000 })
    let stats = recordGame({ mode: 'ai', difficulty: 'hard', outcome: 'loss', durationMs: 30_000 })
    expect(stats.ai.hard).toMatchObject({ played: 3, wins: 2, losses: 1, streak: 0, bestStreak: 2, fastestWinMs: 60_000 })
    stats = recordGame({ mode: 'local', outcome: 'o', durationMs: 1000 })
    expect(stats.local).toMatchObject({ played: 1, oWins: 1 })
    expect(stats.totalTimeMs).toBe(181_000)
  })

  it('does not throw on an unknown difficulty', () => {
    expect(() => recordGame({ mode: 'ai', difficulty: 'impossible', outcome: 'win' })).not.toThrow()
  })
})

describe('off-board results', () => {
  it('count as a win but never as the fastest win', () => {
    window.localStorage.clear()
    const stats = recordGame({ mode: 'online', outcome: 'win', durationMs: 5000, offBoard: true })
    expect(stats.online).toMatchObject({ played: 1, wins: 1, fastestWinMs: null })
  })
})
