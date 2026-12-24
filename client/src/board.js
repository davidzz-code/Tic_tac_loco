import { TURNS, WINNER_COMBOS } from "./constants";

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

export function checkWinnerMainBoard(boardToCheck) {
  for (const combo of WINNER_COMBOS) {
    const [a, b, c] = combo

    const valueA = boardToCheck[a]
    const valueB = boardToCheck[b]
    const valueC = boardToCheck[c]
    if (
      valueA &&
      !Array.isArray(valueA) &&
      valueA === valueB &&
      valueA === valueC
    )
    {
      return valueA
    }
  }
  return null
}

// Like checkWinnerMainBoard but also returns which three sub-boards won,
// so we can draw the winning line. Returns { mark, combo } or null.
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