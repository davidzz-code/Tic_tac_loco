import { memo, useRef } from 'react'
import { GAME_MODES, TURNS } from '../constants'
import Mark from './Mark'

// Memoized so hovering (which re-renders Board) doesn't redraw all 81 cells.
export default memo(function Square({ children, boardIndex, squareIndex, updateBoard, isSelected, disableClick = true, style, opacity = 'opacity-100', gameMode, turn, animateMark = false, previewMark = null, cellId, drawDelayMs = 0, onHover, confirmTap = false, isPending = false, onPick, highlighted = false, hovered = false }) {
  const selectedStyle = isSelected ? '' : `${opacity}`
  const showGhost = !children && previewMark && !disableClick
  const pointerTypeRef = useRef('mouse')

  function handleClick() {
    if (!disableClick) {
      if (gameMode === GAME_MODES.SINGLE && turn === TURNS.O) return
      // Touch: the first tap only picks the cell (preview + hint), a second tap on it plays.
      if (confirmTap && onPick && pointerTypeRef.current !== 'mouse' && !isPending) {
        if (previewMark && !children) onPick({ boardIndex, squareIndex })
        return
      }
      updateBoard(boardIndex, squareIndex)
    }
  }
  return (
    <div
      className={`group h-full font-bold aspect-square flex justify-center items-center rounded-none transition-opacity duration-200 ${highlighted ? 'relative' : ''} ${style} ${selectedStyle}`}
      onClick={handleClick}
      onPointerDown={(e) => { pointerTypeRef.current = e.pointerType }}
      // Only a real mouse movement shows the hint: a board appearing under a still cursor
      // (right after clicking a menu option) fires pointerenter without the user hovering.
      onPointerMove={onHover && ((e) => e.pointerType === 'mouse' && (e.movementX || e.movementY) && onHover({ boardIndex, squareIndex }))}
      onPointerLeave={onHover && (() => onHover(null))}
      data-cell={cellId}
    >
      {highlighted && !children && <span className="tutorial-target pointer-events-none absolute inset-1 rounded-md" />}
      {children ? (
        <Mark value={children} animate={animateMark} drawDelayMs={drawDelayMs} />
      ) : highlighted ? (
        <Mark value={previewMark} className="opacity-40" />
      ) : showGhost && isPending ? (
        <span className="pending-cell w-full h-full flex justify-center items-center rounded-md bg-white/10">
          <Mark value={previewMark} className="opacity-50" />
        </span>
      ) : showGhost ? (
        <Mark value={previewMark} className={`transition-opacity duration-150 ${hovered ? 'opacity-30' : 'opacity-0'}`} />
      ) : null}
    </div>
  );
})
