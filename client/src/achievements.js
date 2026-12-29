import {
  TrophyIcon, Gamepad2Icon, InfinityIcon, GraduationCapIcon, BrainIcon, CrownIcon, FlameIcon, RocketIcon,
  ShieldIcon, ZapIcon, BookOpenCheckIcon, TrendingUpIcon, SwordsIcon, StarIcon, HourglassIcon, HandshakeIcon, SofaIcon, GlobeIcon, MedalIcon,
} from 'lucide-react'
import { DIFFICULTY } from './constants'

// Unlocked achievements (this device only): { [id]: ISO date of unlock }.
const STORAGE_KEY = 'achievements-v1'

const DIAGONALS = ['0,4,8', '2,4,6']

export const totalPlayed = (stats) =>
  Object.values(stats.ai).reduce((n, r) => n + r.played, 0) + stats.local.played + stats.online.played

// `check` gets { stats, game } after the game was recorded in stats. `game` is
// from the local player's point of view: mode 'ai' | 'local' | 'online',
// outcome 'win' | 'loss' | 'draw' (or 'x' | 'o' | 'draw' in local 2-player),
// durationMs, combo (winning sub-board line), mySubBoards / rivalSubBoards at
// the end and maxDeficit (largest sub-board lead the rival had). The texts
// live in i18n under achievement.<id>.name / .desc.
// `progress` (optional) returns [current, goal] for count-based ones.
// `fromStats` (optional) tells from saved stats alone whether it was already earned
// (unlocks it retroactively, e.g. for games played before achievements existed).
export const ACHIEVEMENTS = [
  { id: 'tutorial', icon: BookOpenCheckIcon, check: () => false }, // unlocked by the guided game (unlockById)
  { id: 'first_win', icon: TrophyIcon, check: ({ game }) => game.outcome === 'win',
    fromStats: (stats) => stats.online.wins > 0 || Object.values(stats.ai).some((r) => r.wins > 0) },
  { id: 'games_10', icon: Gamepad2Icon, progress: ({ stats }) => [totalPlayed(stats), 10] },
  { id: 'games_50', icon: InfinityIcon, progress: ({ stats }) => [totalPlayed(stats), 50] },
  { id: 'beat_easy', icon: GraduationCapIcon, check: ({ game }) => won(game, 'ai') && game.difficulty === DIFFICULTY.EASY,
    fromStats: (stats) => stats.ai[DIFFICULTY.EASY].wins > 0 },
  { id: 'beat_medium', icon: BrainIcon, check: ({ game }) => won(game, 'ai') && game.difficulty === DIFFICULTY.MEDIUM,
    fromStats: (stats) => stats.ai[DIFFICULTY.MEDIUM].wins > 0 },
  { id: 'beat_hard', icon: CrownIcon, check: ({ game }) => won(game, 'ai') && game.difficulty === DIFFICULTY.HARD,
    fromStats: (stats) => stats.ai[DIFFICULTY.HARD].wins > 0 },
  { id: 'streak_3', icon: FlameIcon, progress: ({ stats }) => [Math.max(...Object.values(stats.ai).map((r) => r.bestStreak)), 3] },
  { id: 'streak_5_hard', icon: RocketIcon, progress: ({ stats }) => [stats.ai[DIFFICULTY.HARD].bestStreak, 5] },
  { id: 'flawless', icon: ShieldIcon, check: ({ game }) => game.outcome === 'win' && game.rivalSubBoards === 0 },
  { id: 'lightning', icon: ZapIcon, check: ({ game }) => game.outcome === 'win' && game.durationMs < 3 * 60_000 },
  { id: 'comeback', icon: TrendingUpIcon, check: ({ game }) => game.outcome === 'win' && game.maxDeficit >= 2 },
  { id: 'dominator', icon: SwordsIcon, check: ({ game }) => game.outcome === 'win' && game.mySubBoards >= 5 },
  { id: 'diagonal', icon: StarIcon, check: ({ game }) => game.outcome === 'win' && DIAGONALS.includes(game.combo?.join(',')) },
  { id: 'marathon', icon: HourglassIcon, check: ({ game }) => game.durationMs > 10 * 60_000 },
  { id: 'draw', icon: HandshakeIcon, check: ({ game }) => game.outcome === 'draw',
    fromStats: (stats) => stats.local.draws + stats.online.draws + Object.values(stats.ai).reduce((n, r) => n + r.draws, 0) > 0 },
  { id: 'local_first', icon: SofaIcon, check: ({ game }) => game.mode === 'local', fromStats: (stats) => stats.local.played > 0 },
  { id: 'online_first', icon: GlobeIcon, check: ({ game }) => game.mode === 'online', fromStats: (stats) => stats.online.played > 0 },
  { id: 'online_win', icon: MedalIcon, check: ({ game }) => won(game, 'online'), fromStats: (stats) => stats.online.wins > 0 },
]

function won(game, mode) {
  return game.mode === mode && game.outcome === 'win'
}

export function isMet(achievement, ctx) {
  // A game decided off the board (opponent abandoned) only counts towards totals, not how it was played.
  if (ctx.game?.offBoard && !achievement.progress) return achievement.fromStats?.(ctx.stats) ?? false
  if (achievement.progress) {
    const [current, goal] = achievement.progress(ctx)
    return current >= goal
  }
  return achievement.check(ctx)
}

export function loadUnlocked() {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY)) || {}
  } catch (error) {
    console.error('Error reading achievements from storage:', error)
    return {}
  }
}

// Unlocks whatever this game earned; returns the newly unlocked achievements.
export function unlockAchievements(ctx) {
  const unlocked = loadUnlocked()
  const fresh = ACHIEVEMENTS.filter((a) => !unlocked[a.id] && isMet(a, ctx))
  if (!fresh.length) return []
  const now = new Date().toISOString()
  fresh.forEach((a) => { unlocked[a.id] = now })
  save(unlocked)
  return fresh
}

// For achievements earned outside a game (e.g. the guided game). Returns it if newly unlocked.
export function unlockById(id) {
  const unlocked = loadUnlocked()
  const achievement = ACHIEVEMENTS.find((a) => a.id === id)
  if (!achievement || unlocked[id]) return null
  unlocked[id] = new Date().toISOString()
  save(unlocked)
  return achievement
}

function save(unlocked) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(unlocked))
  } catch (error) {
    console.error('Error saving achievements to storage:', error)
  }
}

// Unlocks whatever saved stats alone already prove (count-based ones and `fromStats`).
// Returns the newly unlocked achievements.
export function syncAchievementsFromStats(stats) {
  const unlocked = loadUnlocked()
  const fresh = ACHIEVEMENTS.filter((a) => !unlocked[a.id] && (a.progress ? isMet(a, { stats }) : a.fromStats?.(stats)))
  if (!fresh.length) return []
  const now = new Date().toISOString()
  fresh.forEach((a) => { unlocked[a.id] = now })
  save(unlocked)
  return fresh
}

export function resetAchievements() {
  window.localStorage.removeItem(STORAGE_KEY)
}
