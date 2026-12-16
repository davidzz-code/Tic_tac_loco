import { useEffect, useState } from "react";
import Square from "./Square";
import { TURNS } from "../constants";
import { checkWinnerSmallBoard } from "../board";
import PencilLayer, { xGapMs } from "./Pencil";

const MARK_COLORS = { [TURNS.X]: '#ef4444', [TURNS.O]: '#3b82f6' }; // red-500 / blue-500

// Sub-board the opponent would be sent to by playing `mark` on the hovered cell,
// or null when the cell isn't playable or the opponent would get a free choice.
function opponentTarget(board, activeSquares, { boardIndex, squareIndex }, mark) {
  const sub = board[boardIndex];
  if (!Array.isArray(sub) || sub[squareIndex] || activeSquares[boardIndex].disableClick) return null;
  const target = board[squareIndex];
  if (!Array.isArray(target)) return null;
  if (squareIndex === boardIndex) {
    const after = [...sub];
    after[squareIndex] = mark;
    if (checkWinnerSmallBoard(after)) return null;
  }
  return squareIndex;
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

export default function Board({ board, updateBoard, endGameOpacity, activeSquares, gameMode, turn, previewMark, winningLine, winner, lastMove, boardLocked, showPencil, confirmTap }) {
  const [hovered, setHovered] = useState(null) // cell under the pointer, to hint where the opponent will be sent
  const [picked, setPicked] = useState(null) // touch: cell tapped once, waiting for the confirming tap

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

  const lineColor = winner === TURNS.O ? '#3b82f6' : '#ef4444'
  const line = winningLine ? winningLineCoords(winningLine) : null
  const delayFor = (cellId) => (lastMove?.cellId === cellId ? lastMove.delayMs : 0)
  const pending = picked && previewMark && !boardLocked ? picked : null
  const focus = hovered ?? pending
  const nextTarget = focus && previewMark && !boardLocked ? opponentTarget(board, activeSquares, focus, previewMark) : null
  const hintColor = MARK_COLORS[previewMark === TURNS.X ? TURNS.O : TURNS.X]

  // The board also fits the screen height (header, clock and players row ≈ 13rem, plus safe areas) so it never overflows on short phones.
  return (
    <section
      className={`relative grid grid-cols-3 ${endGameOpacity} mx-auto w-[min(100%,600px,calc(100dvh-13rem-env(safe-area-inset-top)-env(safe-area-inset-bottom)))] aspect-square select-none`}
      style={{ '--x-gap': `${xGapMs(showPencil)}ms` }}
      >
      {board.map((smallBoard, boardIndex) => (
        <div key={boardIndex} className={`relative grid grid-cols-3 ${getBoardStyle(boardIndex)} aspect-square p-1 sm:p-2.5 md:p-4`}>
          <div
            className={`pointer-events-none absolute inset-1 rounded transition-opacity duration-200 ${nextTarget === boardIndex ? 'opacity-100' : 'opacity-0'}`}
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
                  onHover={setHovered}
                  confirmTap={confirmTap}
                  isPending={pending?.boardIndex === boardIndex && pending?.squareIndex === squareIndex}
                  onPick={setPicked}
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
          <line
            x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2}
            stroke={lineColor}
            strokeWidth="3"
            strokeLinecap="round"
            pathLength="1"
            className="winning-line"
            style={{ animationDelay: `${lastMove?.delayMs ?? 0}ms` }}
          />
        </svg>
      )}
      {showPencil && <PencilLayer lastMove={lastMove} />}
    </section>
  );
}
