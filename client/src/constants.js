export const TURNS = {
  X: '✕',
  O: '○',
}

export const WINNER_COMBOS = [
  [0, 1, 2], 
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export const GAME_MODES = {
  SINGLE: 'Jugador VS IA',
  DOUBLE: 'Jugador VS Jugador',
  ONLINE: 'Online'
}

// Time the pencil takes to reach a cell before it starts drawing the mark
// (no wait when the pencil is turned off in the settings).
export const PENCIL_TRAVEL_MS = 320

export const DIFFICULTY = {
  EASY: 'easy',
  MEDIUM: 'medium',
  HARD: 'hard',
}

// Timed mode: minutes each player has for the whole game (no time added per move).
// 'none' = no clock. Not used online (that would need server-side clocks).
export const TIME_CONTROLS = {
  none: null,
  '3': { baseMs: 180_000, incrementMs: 0 },
  '5': { baseMs: 300_000, incrementMs: 0 },
  '10': { baseMs: 600_000, incrementMs: 0 },
}

// Local dev server and Vercel previews (pre) only; never in production.
// Vercel exposes VITE_VERCEL_ENV to Vite builds ('production' | 'preview' | 'development').
export const DEV_TOOLS = import.meta.env.DEV || import.meta.env.VITE_VERCEL_ENV === 'preview'
