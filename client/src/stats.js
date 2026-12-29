import { DIFFICULTY } from './constants'

// Saved stats (this device only). Outcomes are from the local player's point
// of view: 'win' | 'loss' | 'draw' vs the AI and online; 'x' | 'o' | 'draw'
// in 2-player games on the same device.
const STORAGE_KEY = 'stats-v1'

const emptyRecord = () => ({ played: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0, fastestWinMs: null })

export function emptyStats() {
  return {
    ai: Object.fromEntries(Object.values(DIFFICULTY).map((level) => [level, emptyRecord()])),
    local: { played: 0, xWins: 0, oWins: 0, draws: 0 },
    online: emptyRecord(),
    totalTimeMs: 0,
  }
}

// Fills in fields missing from older saved data.
function withDefaults(base, saved) {
  if (!saved || typeof saved !== 'object') return base
  const out = { ...base }
  for (const key of Object.keys(base)) {
    const value = base[key]
    out[key] = value && typeof value === 'object' ? withDefaults(value, saved[key]) : saved[key] ?? value
  }
  return out
}

export function loadStats() {
  try {
    return withDefaults(emptyStats(), JSON.parse(window.localStorage.getItem(STORAGE_KEY)))
  } catch (error) {
    console.error('Error reading stats from storage:', error)
    return emptyStats()
  }
}

function saveStats(stats) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats))
  } catch (error) {
    console.error('Error saving stats to storage:', error)
  }
}

function applyOutcome(record, outcome, durationMs) {
  record.played++
  if (outcome === 'win') {
    record.wins++
    record.streak++
    record.bestStreak = Math.max(record.bestStreak, record.streak)
    if (durationMs && (record.fastestWinMs === null || durationMs < record.fastestWinMs)) record.fastestWinMs = durationMs
  } else {
    record[outcome === 'loss' ? 'losses' : 'draws']++
    record.streak = 0
  }
}

// mode: 'ai' | 'local' | 'online'. Returns the updated stats.
// offBoard: decided off the board (opponent abandoned / connection lost) — no fastest-win record.
export function recordGame({ mode, difficulty, outcome, durationMs = 0, offBoard = false }) {
  durationMs = Math.round(durationMs)
  const stats = loadStats()
  if (mode === 'ai') {
    if (stats.ai[difficulty]) applyOutcome(stats.ai[difficulty], outcome, offBoard ? 0 : durationMs)
  }
  else if (mode === 'online') applyOutcome(stats.online, outcome, offBoard ? 0 : durationMs)
  else {
    stats.local.played++
    stats.local[outcome === 'x' ? 'xWins' : outcome === 'o' ? 'oWins' : 'draws']++
  }
  stats.totalTimeMs += durationMs
  saveStats(stats)
  return stats
}

export function resetStats() {
  saveStats(emptyStats())
}
