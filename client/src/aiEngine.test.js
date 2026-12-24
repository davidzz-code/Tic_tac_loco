import { describe, it, expect } from 'vitest'
import { TURNS } from './constants'
import { getAiMove } from './aiEngine'

const X = TURNS.X
const O = TURNS.O
const emptyBoard = () => Array.from({ length: 9 }, () => Array(9).fill(null))

describe('getAiMove', () => {
  it('plays in the sub-board it is sent to', () => {
    const [b] = getAiMove(emptyBoard(), 3, 'medium')
    expect(b).toBe(3)
  })

  it('plays anywhere when sent to a full sub-board', () => {
    const board = emptyBoard()
    board[0] = [X, O, X, X, O, O, O, X, X]
    const [b, s] = getAiMove(board, 0, 'medium')
    expect(b).not.toBe(0)
    expect(board[b][s]).toBeNull()
  })

  it('takes an immediate win on hard', () => {
    const board = emptyBoard()
    board[0] = O
    board[1] = O
    board[2] = [O, O, null, X, X, null, null, null, null]
    expect(getAiMove(board, 2, 'hard')).toEqual([2, 2])
  })
})
