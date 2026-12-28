import { TURNS, GAME_MODES, DIFFICULTY, TIME_CONTROLS } from './constants'
import { checkEndGame, findMainWinner } from './board'

// The local game in progress (2 players / vs AI) is kept in localStorage so a
// reload continues it. Anything malformed, or a game that already ended, is
// dropped and a new game starts: bad storage must never crash the app.
const KEYS = ['board', 'turn', 'active-squares', 'game-elapsed', 'game-time-control', 'game-clocks']
const MARKS = [TURNS.X, TURNS.O]

const isCell = (cell) => cell === null || MARKS.includes(cell)
const isSubBoard = (sub) => MARKS.includes(sub) || (Array.isArray(sub) && sub.length === 9 && sub.every(isCell))
export const isValidBoard = (board) => Array.isArray(board) && board.length === 9 && board.every(isSubBoard)
const isValidActiveSquares = (squares) =>
  Array.isArray(squares) && squares.length === 9 && squares.every((s) => s && typeof s.disableClick === 'boolean')

function readJson(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key))
  } catch {
    return null
  }
}

export function clearSavedGame() {
  KEYS.forEach((key) => window.localStorage.removeItem(key))
}

// Returns { board, turn, activeSquares | null, elapsedMs, timeControl, clocks | null } or null (and clears storage) when there is nothing valid to resume.
export function loadSavedGame() {
  if (window.localStorage.getItem('board') === null) return null
  const board = readJson('board')
  const turn = window.localStorage.getItem('turn')
  if (!isValidBoard(board) || !MARKS.includes(turn) || findMainWinner(board) || checkEndGame(board)) {
    clearSavedGame()
    return null
  }
  const activeSquares = readJson('active-squares')
  return {
    board,
    turn,
    activeSquares: isValidActiveSquares(activeSquares) ? activeSquares : null,
    elapsedMs: Math.max(0, Number(window.localStorage.getItem('game-elapsed')) || 0),
    timeControl: readTimeControl('game-time-control'),
    clocks: readClocks(),
  }
}

// A time control key from TIME_CONTROLS ('none' when missing or unknown).
export function readTimeControl(key = 'time-control') {
  const value = window.localStorage.getItem(key)
  return Object.hasOwn(TIME_CONTROLS, value) ? value : 'none'
}

function readClocks() {
  const clocks = readJson('game-clocks')
  const valid = clocks && MARKS.every((mark) => Number.isFinite(clocks[mark]) && clocks[mark] >= 0)
  return valid ? clocks : null
}

export function readGameMode() {
  const mode = window.localStorage.getItem('game-mode')
  return Object.values(GAME_MODES).includes(mode) ? mode : ''
}

export function readDifficulty() {
  const level = window.localStorage.getItem('difficulty')
  return Object.values(DIFFICULTY).includes(level) ? level : DIFFICULTY.MEDIUM
}
