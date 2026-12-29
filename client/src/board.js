import { WINNER_COMBOS, TURNS } from "./constants";

export const createEmptyBoard = () => Array.from({ length: 9 }, () => Array(9).fill(null))

export const createActiveSquares = () =>
  Array.from({ length: 9 }, () => ({
    opacity: 'opacity-100',
    disableClick: false,
    hover: 'hover:cursor-pointer',
  }))

export function checkWinnerSmallBoard(boardToCheck) {
  for (const combo of WINNER_COMBOS) {
    const [a, b, c] = combo
    if (
      boardToCheck[a] &&
      boardToCheck[a] === boardToCheck[b] &&
      boardToCheck[a] === boardToCheck[c]
    )
    {
      return boardToCheck[a]
    }
  }
  return null
}

// Winner of the main board and which three sub-boards won (to draw the
// winning line). Returns { mark, combo } or null.
export function findMainWinner(boardToCheck) {
  for (const combo of WINNER_COMBOS) {
    const [a, b, c] = combo
    const valueA = boardToCheck[a]
    if (
      valueA &&
      !Array.isArray(valueA) &&
      valueA === boardToCheck[b] &&
      valueA === boardToCheck[c]
    ) {
      return { mark: valueA, combo }
    }
  }
  return null
}

// A sub-board can still be played if it isn't won and has a free cell. A full
// board with no winner is closed too (same rule as the AI engine).
export function isPlayable(subBoard) {
  return Array.isArray(subBoard) && subBoard.some((cell) => cell === null)
}

// No main-board winner and nowhere left to play: the game is a draw.
export function checkEndGame(boardToCheck) {
  return !boardToCheck.some(isPlayable)
}

export function redirectMove(newBoard, squareIndex, activeSquares) {
  const disabledSquaresStyle = {
    opacity: 'opacity-25',
    disableClick: true,
    hover: '',
  }
  
  const activeSquaresStyle = {
    opacity: 'opacity-100',
    disableClick: false,
    hover: 'hover:cursor-pointer',
  }

  // Sent to a won or full sub-board: free choice.
  return activeSquares.map((_, index) => {
    if (!isPlayable(newBoard[squareIndex])) {
      return activeSquaresStyle
    }
    return index === squareIndex ? activeSquaresStyle : disabledSquaresStyle
  })
}

// Rebuilds a game from its moves ([[board, square], …], ✕ first), as App.updateBoard plays them.
// Used to resume an online match after a reload. Stops at an illegal move (returns what came before).
// winner: mark, false (draw) or null; combo: the winning sub-boards; last: the last move played.
export function replayMoves(moves) {
  let board = createEmptyBoard()
  let activeSquares = createActiveSquares()
  let turn = TURNS.X
  let winner = null
  let combo = null
  let last = null
  for (const [boardIndex, squareIndex] of moves) {
    const sub = board[boardIndex]
    if (winner !== null || !Array.isArray(sub) || sub[squareIndex] !== null || activeSquares[boardIndex].disableClick) break
    board = [...board]
    board[boardIndex] = [...sub]
    board[boardIndex][squareIndex] = turn
    const subWinner = checkWinnerSmallBoard(board[boardIndex])
    if (subWinner) board[boardIndex] = subWinner
    const main = subWinner ? findMainWinner(board) : null
    if (main) [winner, combo] = [main.mark, main.combo]
    else if (checkEndGame(board)) winner = false
    activeSquares = redirectMove(board, squareIndex, activeSquares)
    last = { mark: turn, boardIndex, squareIndex, wonSubBoard: Boolean(subWinner) }
    turn = turn === TURNS.X ? TURNS.O : TURNS.X
  }
  return { board, activeSquares, turn, winner, combo, last }
}
