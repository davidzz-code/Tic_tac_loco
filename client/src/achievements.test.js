import { describe, it, expect } from 'vitest'
import { unlockAchievements, unlockById, syncAchievementsFromStats, loadUnlocked } from './achievements'
import { emptyStats } from './stats'

const game = (over) => ({ mode: 'ai', difficulty: 'easy', outcome: 'win', durationMs: 200_000, combo: [0, 1, 2], mySubBoards: 3, rivalSubBoards: 1, maxDeficit: 0, ...over })

describe('achievements', () => {
  it('unlocks what a game earned, only once', () => {
    const stats = emptyStats()
    const first = unlockAchievements({ stats, game: game({ durationMs: 60_000, combo: [0, 4, 8], rivalSubBoards: 0 }) }).map((a) => a.id)
    expect(first).toEqual(expect.arrayContaining(['first_win', 'beat_easy', 'lightning', 'diagonal', 'flawless']))
    expect(unlockAchievements({ stats, game: game() })).toEqual([])
  })

  it('unlockById is idempotent', () => {
    expect(unlockById('tutorial')?.id).toBe('tutorial')
    expect(unlockById('tutorial')).toBeNull()
  })

  it('unlocks retroactively from saved stats', () => {
    const stats = emptyStats()
    stats.ai.easy = { ...stats.ai.easy, played: 10, wins: 4, bestStreak: 3 }
    const ids = syncAchievementsFromStats(stats).map((a) => a.id)
    expect(ids).toEqual(expect.arrayContaining(['first_win', 'beat_easy', 'games_10', 'streak_3']))
    expect(ids).not.toContain('beat_hard')
    expect(Object.keys(loadUnlocked())).toEqual(expect.arrayContaining(ids))
  })
})

describe('off-board games', () => {
  it('only unlock achievements based on totals', async () => {
    const { isMet, ACHIEVEMENTS } = await import('./achievements')
    const { emptyStats } = await import('./stats')
    const stats = emptyStats()
    Object.assign(stats.online, { played: 1, wins: 1 })
    const game = { mode: 'online', outcome: 'win', durationMs: 5000, rivalSubBoards: 0, mySubBoards: 0, maxDeficit: 0, offBoard: true }
    const met = ACHIEVEMENTS.filter((a) => !a.progress && isMet(a, { stats, game })).map((a) => a.id)
    expect(met).toContain('online_win')
    expect(met).not.toContain('lightning')
    expect(met).not.toContain('flawless')
  })
})
