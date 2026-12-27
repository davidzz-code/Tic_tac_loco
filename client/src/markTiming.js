import { TURNS, PENCIL_TRAVEL_MS } from './constants'

// Stroke timings of a drawn mark, kept in sync with .mark-draw / .mark-x-2 /
// .mark-o in index.css. Used by the board (when to reveal the next move), the
// sound (when each scratch plays) and the pencil animation.
export const X_STROKE_MS = 200
export const X_SECOND_STROKE_DELAY_MS = 240 // leaves room for the pencil's hop between strokes
const X_SECOND_STROKE_DELAY_NO_PENCIL_MS = 160
export const O_STROKE_MS = 420

// Delay of the X's second stroke; shorter when there is no pencil to hop.
export function xGapMs(withPencil) {
  return withPencil ? X_SECOND_STROKE_DELAY_MS : X_SECOND_STROKE_DELAY_NO_PENCIL_MS
}

// Time from the start of a pencil's travel (or the tap, without pencil)
// until the mark is fully drawn.
export function pencilDrawMs(mark, withPencil) {
  const travelMs = withPencil ? PENCIL_TRAVEL_MS : 0
  return travelMs + (mark === TURNS.X ? xGapMs(withPencil) + X_STROKE_MS : O_STROKE_MS)
}
