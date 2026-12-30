// Scenes for the "How to play" slides, drawn by RuleBoard.
// Boards and cells are numbered 0–8, left to right and top to bottom.

// Marks per board as 9-char strings: X, O or '.' for empty cells.
const parse = (rows) => Object.fromEntries(Object.entries(rows).map(([b, s]) => [b, [...s]]))

export const RULE_SCENES = {
  // Three won boards in a row win the game.
  goal: {
    won: { 3: 'X', 4: 'X', 5: 'X' },
    active: [6],
    marks: parse({ 0: '.O.OXX...', 1: '...O.....', 2: '........X', 6: 'OO.X.....', 7: '....O....', 8: '....O....' }),
  },
  // A small board is classic tic-tac-toe.
  small: {
    active: [4],
    marks: parse({ 0: '.O.XO..XO', 1: 'X.OXO..XX', 2: '.O.XX...O', 3: 'XOX..O...', 4: 'X.XO..O..', 5: 'OO..O...X', 6: '.X..X.OO.', 7: '.XO.O.X.O', 8: 'XOX..X...' }),
  },
  // Three in a row on a small board…
  winSmall: {
    active: [4],
    marks: parse({ 0: '.O.XO..XO', 1: 'X.OXO..XX', 2: '.O.XX...O', 3: 'XOX..O...', 4: 'XXXO..O..', 5: 'OO..O...X', 6: '.X..X.OO.', 7: '.XO.O.X.O', 8: 'XOX..X...' }),
    rings: [{ board: 4 }],
  },
  // …locks it with your symbol.
  locked: {
    won: { 4: 'X' },
    marks: parse({ 0: '.O.XO..XO', 1: 'X.OXO..XX', 2: '.O.XX...O', 3: 'XOX..O...', 5: 'OO..O...X', 6: '.X..X.OO.', 7: '.XO.O.X.O', 8: 'XOX..X...' }),
    rings: [{ board: 4 }],
  },
  // Playing the centre cell sends the rival to the centre board.
  sendCentre: {
    active: [4],
    marks: parse({ 0: '....X....' }),
    rings: [{ board: 0, cell: 4 }, { board: 4 }],
    arrows: [{ from: { board: 0, cell: 4 }, to: { board: 4 } }],
  },
  // The top-right cell sends them to the top-right board.
  sendCorner: {
    active: [2],
    marks: parse({ 0: '....X....', 4: '..O......' }),
    rings: [{ board: 4, cell: 2 }, { board: 2 }],
    arrows: [{ from: { board: 4, cell: 2 }, to: { board: 2 } }],
  },
  // Being sent to a won board…
  sentToWon: {
    won: { 2: 'X', 8: 'O' },
    active: [4],
    marks: parse({ 0: 'X..O.....', 1: '........X', 3: 'O........', 4: '........X', 6: '.......X.', 7: '....X....' }),
    rings: [{ board: 4, cell: 8 }],
    arrows: [{ from: { board: 4, cell: 8 }, to: { board: 8 } }],
  },
  // …lets you play on any free board.
  playAnywhere: {
    won: { 2: 'X', 8: 'O' },
    active: [0, 1, 3, 4, 5, 6, 7],
    marks: parse({ 0: 'X..O.....', 1: '........X', 3: 'O........', 4: '........X', 6: '.......X.', 7: '....X....' }),
  },
}
