import { describe, it, expect } from 'vitest'
import { TURNS } from './constants'
import { loadSavedGame, readGameMode, readDifficulty } from './savedGame'

const X = TURNS.X
const emptyBoard = () => Array.from({ length: 9 }, () => Array(9).fill(null))
const save = (values) => Object.entries(values).forEach(([k, v]) => window.localStorage.setItem(k, v))

describe('loadSavedGame', () => {
  it('restores a valid game in progress', () => {
    const board = emptyBoard()
    board[4][4] = X
    save({ board: JSON.stringify(board), turn: TURNS.O, 'game-elapsed': '4200' })
    expect(loadSavedGame()).toMatchObject({ board, turn: TURNS.O, activeSquares: null, elapsedMs: 4200 })
  })

  it.each([
    ['a number', '123'],
    ['a string', '"str"'],
    ['an object', '{}'],
    ['an empty array', '[]'],
    ['invalid JSON', 'garbage'],
    ['bad cells', JSON.stringify(Array.from({ length: 9 }, () => Array(9).fill('Z')))],
  ])('drops a corrupted board (%s) and clears storage', (_, value) => {
    save({ board: value, turn: X })
    expect(loadSavedGame()).toBeNull()
    expect(window.localStorage.getItem('board')).toBeNull()
  })

  it('drops an unknown turn', () => {
    save({ board: JSON.stringify(emptyBoard()), turn: 'garbage' })
    expect(loadSavedGame()).toBeNull()
  })

  it('does not resume a finished game', () => {
    const board = emptyBoard()
    board[0] = X
    board[1] = X
    board[2] = X
    save({ board: JSON.stringify(board), turn: TURNS.O })
    expect(loadSavedGame()).toBeNull()
  })

  it('ignores malformed active squares but keeps the game', () => {
    save({ board: JSON.stringify(emptyBoard()), turn: X, 'active-squares': '[]' })
    expect(loadSavedGame()).toMatchObject({ activeSquares: null })
  })
})

describe('readGameMode / readDifficulty', () => {
  it('fall back on unknown values', () => {
    save({ 'game-mode': 'nope', difficulty: 'impossible' })
    expect(readGameMode()).toBe('')
    expect(readDifficulty()).toBe('medium')
  })
})

describe('timed games', () => {
  it('restores the time control and the clocks', () => {
    save({ board: JSON.stringify(emptyBoard()), turn: X, 'game-time-control': '5', 'game-clocks': JSON.stringify({ '✕': 1000, '○': 2000 }) })
    expect(loadSavedGame()).toMatchObject({ timeControl: '5', clocks: { '✕': 1000, '○': 2000 } })
  })
  it('ignores unknown controls and broken clocks', () => {
    save({ board: JSON.stringify(emptyBoard()), turn: X, 'game-time-control': '99+1', 'game-clocks': '{"✕":-5}' })
    expect(loadSavedGame()).toMatchObject({ timeControl: 'none', clocks: null })
  })
})
