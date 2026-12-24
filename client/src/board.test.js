import { describe, it, expect } from 'vitest'
import { TURNS } from './constants'
import { checkWinnerSmallBoard, findMainWinner, checkEndGame, isPlayable, redirectMove } from './board'

const X = TURNS.X
const O = TURNS.O
const empty = () => Array(9).fill(null)
const emptyBoard = () => Array.from({ length: 9 }, empty)
const allActive = () => Array.from({ length: 9 }, () => ({ disableClick: false }))
const openSubs = (squares) => squares.flatMap((s, i) => (s.disableClick ? [] : [i]))
// A full small board with no three in a row.
const FULL_NO_WINNER = [X, O, X, X, O, O, O, X, X]

describe('checkWinnerSmallBoard', () => {
  it('finds rows, columns and diagonals', () => {
    expect(checkWinnerSmallBoard([X, X, X, null, null, null, null, null, null])).toBe(X)
    expect(checkWinnerSmallBoard([O, null, null, O, null, null, O, null, null])).toBe(O)
    expect(checkWinnerSmallBoard([null, null, X, null, X, null, X, null, null])).toBe(X)
  })
  it('returns null without a line', () => {
    expect(checkWinnerSmallBoard(FULL_NO_WINNER)).toBeNull()
  })
})

describe('findMainWinner', () => {
  it('returns the mark and the winning sub-boards', () => {
    const board = emptyBoard()
    board[0] = X
    board[4] = X
    board[8] = X
    expect(findMainWinner(board)).toEqual({ mark: X, combo: [0, 4, 8] })
  })
  it('ignores sub-boards still in play', () => {
    expect(findMainWinner(emptyBoard())).toBeNull()
  })
})

describe('isPlayable', () => {
  it('is false for won and for full sub-boards', () => {
    expect(isPlayable(empty())).toBe(true)
    expect(isPlayable(X)).toBe(false)
    expect(isPlayable(FULL_NO_WINNER)).toBe(false)
  })
})

describe('redirectMove', () => {
  it('sends the opponent to the sub-board matching the cell', () => {
    expect(openSubs(redirectMove(emptyBoard(), 2, allActive()))).toEqual([2])
  })
  it('gives free choice when that sub-board is won', () => {
    const board = emptyBoard()
    board[2] = O
    expect(openSubs(redirectMove(board, 2, allActive()))).toHaveLength(9)
  })
  it('gives free choice when that sub-board is full with no winner (no deadlock)', () => {
    const board = emptyBoard()
    board[0] = [...FULL_NO_WINNER]
    expect(openSubs(redirectMove(board, 0, allActive()))).toHaveLength(9)
  })
})

describe('checkEndGame', () => {
  it('is a draw when every sub-board is won or full', () => {
    const board = [X, O, X, O, [...FULL_NO_WINNER], X, O, X, O]
    expect(findMainWinner(board)).toBeNull()
    expect(checkEndGame(board)).toBe(true)
  })
  it('is not over while a sub-board has a free cell', () => {
    const board = [X, O, X, O, [...FULL_NO_WINNER], X, O, X, empty()]
    expect(checkEndGame(board)).toBe(false)
  })
})
