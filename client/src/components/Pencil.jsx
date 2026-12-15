import { useLayoutEffect, useRef } from 'react'
import { TURNS, PENCIL_TRAVEL_MS } from '../constants'

const COLORS = {
  [TURNS.X]: { body: '#ef4444', dark: '#b91c1c' }, // red-500 / red-700
  [TURNS.O]: { body: '#3b82f6', dark: '#1d4ed8' }, // blue-500 / blue-700
}

// Stroke timings, kept in sync with .mark-draw / .mark-x-2 / .mark-o in index.css.
const X_STROKE_MS = 200
const X_SECOND_STROKE_DELAY_MS = 240 // leaves room for the pencil's hop between strokes
const X_SECOND_STROKE_DELAY_NO_PENCIL_MS = 160
const O_STROKE_MS = 420
const LIFT_MS = 200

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

// Pencil size relative to the board width.
const SIZE_RATIO = 0.16

// The pencil artwork: tip at the SVG origin, body going up-right at 45°.
// The viewBox puts the origin at (8, 90) of a 98-unit box.
const TIP_X = 8 / 98
const TIP_Y = 90 / 98

// CSS `ease-out` = cubic-bezier(0, 0, 0.58, 1). Returns the eased progress for
// a linear time fraction, so the pencil tip matches the dash animation.
function easeOut(time) {
  const x1 = 0, x2 = 0.58
  const bx = (t) => 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t ** 2 * x2 + t ** 3
  const by = (t) => 3 * (1 - t) * t ** 2 + t ** 3
  let lo = 0, hi = 1, t = time
  for (let i = 0; i < 20; i++) {
    t = (lo + hi) / 2
    if (bx(t) < time) lo = t
    else hi = t
  }
  return by(t)
}

// Points (0..100 viewBox units) along each stroke of a mark, as functions of
// progress 0..1. They mirror the geometry in Mark.jsx.
const STROKES = {
  [TURNS.X]: [
    (p) => ({ x: 22 + 56 * p, y: 22 + 56 * p }),
    (p) => ({ x: 78 - 56 * p, y: 22 + 56 * p }),
  ],
  [TURNS.O]: [
    (p) => ({ x: 50 + 33 * Math.cos(2 * Math.PI * p), y: 50 + 33 * Math.sin(2 * Math.PI * p) }),
  ],
}

function buildKeyframes(mark, toPx, from, size) {
  const travel = PENCIL_TRAVEL_MS
  const strokes = mark === TURNS.X
    ? [{ fn: STROKES[mark][0], start: 0, dur: X_STROKE_MS }, { fn: STROKES[mark][1], start: X_SECOND_STROKE_DELAY_MS, dur: X_STROKE_MS }]
    : [{ fn: STROKES[mark][0], start: 0, dur: O_STROKE_MS }]
  const drawEnd = strokes[strokes.length - 1].start + strokes[strokes.length - 1].dur
  const total = travel + drawEnd + LIFT_MS

  const frames = []
  const add = (ms, pt, opacity = 1, easing = 'linear') =>
    frames.push({ offset: ms / total, transform: `translate(${pt.x}px, ${pt.y}px)`, opacity, easing })

  const first = toPx(strokes[0].fn(0))
  add(0, from, 0, 'ease-in-out')
  add(travel * 0.25, { x: from.x + (first.x - from.x) * 0.15, y: from.y + (first.y - from.y) * 0.15 }, 1, 'ease-in-out')

  const SAMPLES = 24
  strokes.forEach(({ fn, start, dur }, i) => {
    for (let s = 0; s <= SAMPLES; s++) {
      const f = s / SAMPLES
      // Hop between strokes eases in/out; the stroke itself is linear between samples.
      const easing = s === SAMPLES && i < strokes.length - 1 ? 'ease-in-out' : 'linear'
      add(travel + start + dur * f, toPx(fn(easeOut(f))), 1, easing)
    }
  })

  const last = toPx(strokes[strokes.length - 1].fn(1))
  const liftTo = { x: last.x + size * 0.12, y: last.y - size * 0.12 }
  frames[frames.length - 1].easing = 'ease-out'
  add(total, liftTo, 0)

  return { frames, total, rest: liftTo }
}

function PencilArt({ mark }) {
  const { body, dark } = COLORS[mark]
  return (
    <svg viewBox="-8 -90 98 98" className="w-full h-full overflow-visible">
      <g transform="rotate(-45)">
        <rect x="96" y="-9" width="9" height="18" fill="#d1d5db" />
        <rect x="104" y="-9" width="13" height="18" rx="4" fill="#f9a8d4" />
        <rect x="26" y="-9" width="71" height="18" fill={body} />
        <rect x="26" y="-3" width="71" height="6" fill={dark} />
        <polygon points="0,0 26,-9 26,9" fill="#f5d6a0" />
        <polygon points="0,0 9,-3.1 9,3.1" fill={dark} />
      </g>
    </svg>
  )
}

// Overlay with one pencil per player. On every new move the matching pencil
// travels to the cell and traces the mark's strokes while Mark.jsx draws them.
export default function PencilLayer({ lastMove }) {
  const layerRef = useRef(null)
  const pencilRefs = useRef({})
  const animations = useRef({})
  const restPoints = useRef({})

  useLayoutEffect(() => {
    if (!lastMove) {
      Object.values(animations.current).forEach((a) => a?.cancel())
      restPoints.current = {}
      return
    }
    if (!lastMove.delayMs) return

    const layer = layerRef.current
    const pencil = pencilRefs.current[lastMove.mark]
    const target = layer?.parentElement?.querySelector(`[data-cell="${lastMove.cellId}"] svg`)
    if (!layer || !pencil || !target) return

    const layerRect = layer.getBoundingClientRect()
    const markRect = target.getBoundingClientRect()
    const size = layerRect.width * SIZE_RATIO
    const toPx = ({ x, y }) => ({
      x: markRect.left - layerRect.left + (markRect.width * x) / 100,
      y: markRect.top - layerRect.top + (markRect.height * y) / 100,
    })

    const from = restPoints.current[lastMove.mark] ?? (lastMove.mark === TURNS.X
      ? { x: -size * 0.3, y: layerRect.height + size * 0.3 }
      : { x: layerRect.width + size * 0.1, y: layerRect.height + size * 0.3 })

    const { frames, total, rest } = buildKeyframes(lastMove.mark, toPx, from, size)
    restPoints.current[lastMove.mark] = rest

    pencil.style.width = `${size}px`
    pencil.style.height = `${size}px`
    pencil.firstChild.style.left = `${-size * TIP_X}px`
    pencil.firstChild.style.top = `${-size * TIP_Y}px`

    animations.current[lastMove.mark]?.cancel()
    animations.current[lastMove.mark] = pencil.animate(frames, { duration: total, delay: lastMove.startDelayMs, fill: 'both' })
  }, [lastMove])

  return (
    <div ref={layerRef} className="pointer-events-none absolute inset-0 z-30 overflow-visible">
      {[TURNS.X, TURNS.O].map((mark) => (
        <div
          key={mark}
          ref={(el) => { pencilRefs.current[mark] = el }}
          className="absolute left-0 top-0 opacity-0"
        >
          <div className="absolute w-full h-full drop-shadow-[2px_3px_2px_rgba(0,0,0,0.35)]">
            <PencilArt mark={mark} />
          </div>
        </div>
      ))}
    </div>
  )
}
