import { useCallback, useEffect, useState } from "react";
import Square from "./Square";
import { TURNS } from "../constants";
import { checkWinnerSmallBoard, isPlayable } from "../board";
import PencilLayer from "./Pencil";
import { xGapMs } from "../markTiming";

const MARK_COLORS = { [TURNS.X]: '#ef4444', [TURNS.O]: '#3b82f6' }; // red-500 / blue-500

// Sub-board the opponent would be sent to by playing `mark` on the hovered cell,
// or null when the cell isn't playable or the opponent would get a free choice.
function opponentTarget(board, activeSquares, { boardIndex, squareIndex }, mark) {
  const sub = board[boardIndex];
  if (!Array.isArray(sub) || sub[squareIndex] || activeSquares[boardIndex].disableClick) return null;
  let target = board[squareIndex];
  if (squareIndex === boardIndex) {
    // Sent back to the board being played: judge it as it will be after this move.
    target = [...sub];
    target[squareIndex] = mark;
    if (checkWinnerSmallBoard(target)) return null;
  }
  return isPlayable(target) ? squareIndex : null;
}

// Center of a sub-board (index 0..8) as SVG coords in a 0..100 viewBox.
const subCenter = (i) => ({
  x: ((i % 3) + 0.5) / 3 * 100,
  y: (Math.floor(i / 3) + 0.5) / 3 * 100,
});

function winningLineCoords(combo) {
  const a = subCenter(combo[0]);
  const b = subCenter(combo[2]);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ext = 9; // extend a bit past the end sub-boards for a strike-through look
  const ux = (dx / len) * ext;
  const uy = (dy / len) * ext;
  return { x1: a.x - ux, y1: a.y - uy, x2: b.x + ux, y2: b.y + uy };
}

export default function Board({ board, updateBoard, endGameOpacity, activeSquares, gameMode, turn, previewMark, winningLine, winner, lastMove, boardLocked, showPencil, confirmTap, highlightBoard = null, highlightCell = null, reservedHeight = '13rem' }) {
  const [hovered, setHovered] = useState(null) // cell under the pointer, to hint where the opponent will be sent
  const [picked, setPicked] = useState(null) // touch: cell tapped once, waiting for the confirming tap
  // Pointer moves fire often: keep the same object while still over the same cell, so Board doesn't re-render.
  const handleHover = useCallback((cell) => setHovered((prev) => (
    cell && prev && prev.boardIndex === cell.boardIndex && prev.squareIndex === cell.squareIndex ? prev : cell
  )), [])

  // Any move (or a reset) drops the pending pick.
  useEffect(() => setPicked(null), [board])
  const getSquareStyle = (index) => {
    if (index === 4) return 'border-2 border-gray-200'
    if (index === 1 || index === 7) return 'border-x-2 border-gray-200'
    if (index === 3 || index === 5) return 'border-y-2 border-gray-200'
    return 'border-2 border-transparent'
  }

  const getBoardStyle = (index) => {
    let borderStyle = 'border-4 border-yellow-600'
    if (index % 3 === 0) borderStyle += ' border-l-transparent'
    if (index % 3 === 2) borderStyle += ' border-r-transparent'
    if (Math.floor(index / 3) === 0) borderStyle += ' border-t-0'
    if (Math.floor(index / 3) === 2) borderStyle += ' border-b-0'
    return borderStyle
  };

  // Lighter tint of the winner's colour (blue-300 / red-300) over a dark halo, so the line
  // reads as its own layer instead of blending into the marks it crosses.
  const lineColor = winner === TURNS.O ? '#93c5fd' : '#fca5a5'
  const line = winningLine ? winningLineCoords(winningLine) : null
  const delayFor = (cellId) => (lastMove?.cellId === cellId ? lastMove.delayMs : 0)
  const pending = picked && previewMark && !boardLocked ? picked : null
  const focus = hovered ?? pending
  const nextTarget = focus && previewMark && !boardLocked ? opponentTarget(board, activeSquares, focus, previewMark) : null
  const hintColor = MARK_COLORS[previewMark === TURNS.O ? TURNS.X : TURNS.O]
  // A forced highlight (guided game) wins over the hover / tap hint.
  const shownTarget = highlightBoard ?? nextTarget

  // The board also fits the screen height (minus what's around it: header, clock and players row ≈ 13rem, plus safe areas)
  // so it never overflows on short phones.
  return (
    <section
      data-board
      className={`relative grid grid-cols-3 ${endGameOpacity} mx-auto aspect-square select-none`}
      style={{
        width: `min(100%, 600px, calc(100dvh - ${reservedHeight} - env(safe-area-inset-top) - env(safe-area-inset-bottom)))`,
        '--x-gap': `${xGapMs(showPencil)}ms`,
      }}
      >
      {board.map((smallBoard, boardIndex) => (
        <div key={boardIndex} data-subboard={boardIndex} className={`relative grid grid-cols-3 ${getBoardStyle(boardIndex)} aspect-square p-0.5 sm:p-2.5 md:p-4`}>
          <div
            className={`pointer-events-none absolute inset-1 rounded transition-opacity duration-200 ${shownTarget === boardIndex ? 'opacity-100' : 'opacity-0'}`}
            style={{ background: `${hintColor}14`, boxShadow: `inset 0 0 0 1.5px ${hintColor}66` }}
          />
          {
            Array.isArray(smallBoard) ?
              smallBoard.map((square, squareIndex) => (
                <Square
                  key={squareIndex}
                  boardIndex={boardIndex}
                  squareIndex={squareIndex}
                  updateBoard={updateBoard}
                  disableClick={boardLocked || activeSquares[boardIndex].disableClick}
                  style={`${activeSquares[boardIndex].opacity} ${boardLocked ? '' : activeSquares[boardIndex].hover} ${getSquareStyle(squareIndex)}`}
                  gameMode={gameMode}
                  turn={turn}
                  animateMark
                  previewMark={previewMark}
                  cellId={`${boardIndex}-${squareIndex}`}
                  drawDelayMs={delayFor(`${boardIndex}-${squareIndex}`)}
                  onHover={handleHover}
                  hovered={hovered?.boardIndex === boardIndex && hovered?.squareIndex === squareIndex}
                  confirmTap={confirmTap}
                  isPending={pending?.boardIndex === boardIndex && pending?.squareIndex === squareIndex}
                  onPick={setPicked}
                  highlighted={highlightCell === `${boardIndex}-${squareIndex}`}
                >
                  {square}
                </Square>
              )) :
              (
                <Square
                  key={boardIndex}
                  boardIndex={boardIndex}
                  updateBoard={updateBoard}
                  disableClick={true}
                  style=''
                  gameMode = { gameMode }
                  turn = { turn }
                  animateMark
                  cellId={`${boardIndex}-big`}
                  drawDelayMs={delayFor(`${boardIndex}-big`)}
                >
                  {smallBoard}
                </Square>
              )
          }
        </div>
      ))}
      {line && (
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {[{ stroke: '#242424', width: 5 }, { stroke: lineColor, width: 2.6 }].map(({ stroke, width }) => (
            <line
              key={stroke}
              x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2}
              stroke={stroke}
              strokeWidth={width}
              strokeLinecap="round"
              pathLength="1"
              className="winning-line"
              style={{ animationDelay: `${lastMove?.delayMs ?? 0}ms` }}
            />
          ))}
        </svg>
      )}
      {showPencil && <PencilLayer lastMove={lastMove} />}
    </section>
  );
}
