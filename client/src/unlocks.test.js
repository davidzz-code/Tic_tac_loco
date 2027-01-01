import { describe, it, expect, beforeEach } from 'vitest'
import { emptyStats } from './stats'
import { isUnlocked, syncUnlocks, loadUnlocks } from './unlocks'

describe('unlocks', () => {
  beforeEach(() => window.localStorage.clear())

  it('free characters and colours are always available', () => {
    for (const id of ['cruz', 'aro', 'flequi', 'clasico', 'rojo', 'azul', 'blanco']) expect(isUnlocked(id)).toBe(true)
    for (const id of ['corona', 'chispa', 'trota', 'fucsia', 'rosa', 'violeta', 'menta', 'esmeralda']) expect(isUnlocked(id)).toBe(false)
  })

  it('earns items from achievements and stats, once', () => {
    const stats = emptyStats()
    stats.ai.hard.fastestWinMs = 150_000
    stats.online.wins = 6
    const fresh = syncUnlocks({ stats, achievements: { beat_hard: '2027-01-01', streak_3: '2027-01-01' } })
    expect(fresh.map((u) => u.id).sort()).toEqual(['chispa', 'corona', 'esmeralda', 'menta'])
    expect(syncUnlocks({ stats, achievements: { beat_hard: 'x', streak_3: 'x' } })).toEqual([])
    expect(isUnlocked('corona')).toBe(true)
    expect(isUnlocked('trota')).toBe(false)
  })

  it('a slow hard win does not earn Chispa', () => {
    const stats = emptyStats()
    stats.ai.hard.fastestWinMs = 200_000
    expect(syncUnlocks({ stats, achievements: {} })).toEqual([])
  })

  it('keeps earned items after stats are reset', () => {
    const stats = emptyStats()
    stats.online.wins = 10
    syncUnlocks({ stats, achievements: {} })
    syncUnlocks({ stats: emptyStats(), achievements: {} })
    expect(Object.keys(loadUnlocks()).sort()).toEqual(['esmeralda', 'trota'])
  })
})
