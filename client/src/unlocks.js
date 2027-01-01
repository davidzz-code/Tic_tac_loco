// Characters and colours that are earned by playing. Once earned they stay (this device only),
// even if stats or achievements are reset later: { [id]: ISO date }.
import { DIFFICULTY } from './constants'
import { totalPlayed } from './achievements'

const STORAGE_KEY = 'unlocks-v1'

export const FREE = ['cruz', 'aro', 'flequi', 'clasico', 'rojo', 'azul', 'blanco']

// `met` gets { stats, achievements } (achievements: the unlocked ones, { [id]: date }).
// `progress` (count-based ones) returns [current, goal]. Texts live in i18n under unlock.<id>.
export const UNLOCKS = [
  { id: 'corona', kind: 'character', met: ({ achievements }) => !!achievements.beat_hard },
  { id: 'chispa', kind: 'character', met: ({ stats }) => (stats.ai[DIFFICULTY.HARD].fastestWinMs ?? Infinity) < 3 * 60_000 },
  { id: 'trota', kind: 'character', met: ({ stats }) => stats.online.wins >= 10, progress: ({ stats }) => [stats.online.wins, 10] },
  { id: 'fucsia', kind: 'color', met: ({ achievements }) => !!achievements.beat_medium },
  { id: 'rosa', kind: 'color', met: ({ stats }) => totalPlayed(stats) >= 50, progress: ({ stats }) => [totalPlayed(stats), 50] },
  { id: 'violeta', kind: 'color', met: ({ achievements }) => !!achievements.flawless },
  { id: 'menta', kind: 'color', met: ({ achievements }) => !!achievements.streak_3 },
  { id: 'esmeralda', kind: 'color', met: ({ stats }) => stats.online.wins >= 5, progress: ({ stats }) => [stats.online.wins, 5] },
]

export function loadUnlocks() {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY)) || {}
  } catch {
    return {}
  }
}

// [current, goal] towards a count-based unlock, or null.
export function unlockProgress(id, ctx) {
  const progress = UNLOCKS.find((u) => u.id === id)?.progress?.(ctx)
  return progress ? [Math.min(progress[0], progress[1]), progress[1]] : null
}

export const isUnlocked = (id, unlocks = loadUnlocks()) => FREE.includes(id) || !!unlocks[id]

// Saves whatever is now earned; returns the newly unlocked entries of UNLOCKS.
export function syncUnlocks(ctx) {
  const unlocks = loadUnlocks()
  const fresh = UNLOCKS.filter((u) => !unlocks[u.id] && u.met(ctx))
  if (!fresh.length) return []
  const now = new Date().toISOString()
  fresh.forEach((u) => { unlocks[u.id] = now })
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(unlocks))
  } catch {
    // Storage full / blocked: they'll be earned again on the next sync.
  }
  return fresh
}
