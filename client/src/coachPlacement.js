// Where to put the guided game's coach bubble so it never covers what matters.
//
// Candidates, at each of the given widths (heights measured by the caller):
// next to the anchor (below / above / left / right), outside the board (in the
// free space above, below or beside it) or, with no anchor, centred on the
// board. Candidates that don't fit in the stage are dropped; of the rest, any
// that covers a protected element loses to any that doesn't, and ties go to
// the one closest to the anchor.

const GAP_PX = 10
const OUTSIDE_GAP_PX = 6 // tighter when the bubble sits in the free space around the board
const MARGIN_PX = 8
const ARROW_INSET_PX = 18

function relativeRect(el, stageRect) {
  const r = el.getBoundingClientRect()
  return { left: r.left - stageRect.left, top: r.top - stageRect.top, right: r.right - stageRect.left, bottom: r.bottom - stageRect.top }
}

function overlapArea(a, b) {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  return w > 0 && h > 0 ? w * h : 0
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

// stage: positioned container the bubble is absolutely placed in.
// protect: elements to keep visible; protectRects: extra areas already in stage coordinates.
// sizes: [{ width, height }] the bubble can take (e.g. normal and narrow).
// Returns { left, top, width, height, side, arrow } where arrow = { edge, offset } or null.
export function placeBubble({ stage, board, anchor, protect, protectRects = [], sizes }) {
  const stageRect = stage.getBoundingClientRect()
  const B = relativeRect(board, stageRect)
  const A = anchor ? relativeRect(anchor, stageRect) : B
  const ax = (A.left + A.right) / 2
  const ay = (A.top + A.bottom) / 2

  const candidates = sizes.flatMap(({ width, height }) => {
    const centredX = clamp(ax - width / 2, MARGIN_PX, stageRect.width - width - MARGIN_PX)
    const centredY = clamp(ay - height / 2, 0, stageRect.height - height)
    const list = [
      { side: 'below', left: centredX, top: A.bottom + GAP_PX },
      { side: 'above', left: centredX, top: A.top - GAP_PX - height },
      { side: 'left', left: A.left - GAP_PX - width, top: centredY },
      { side: 'right', left: A.right + GAP_PX, top: centredY },
      { side: 'below', left: centredX, top: B.bottom + OUTSIDE_GAP_PX },
      { side: 'above', left: centredX, top: B.top - OUTSIDE_GAP_PX - height },
      { side: 'left', left: B.left - OUTSIDE_GAP_PX - width, top: centredY },
      { side: 'right', left: B.right + OUTSIDE_GAP_PX, top: centredY },
    ]
    if (!anchor) list.push({ side: 'center', left: centredX, top: centredY })
    return list.map((c) => ({ ...c, width, height }))
  })

  const protectedRects = [...protect.map((el) => relativeRect(el, stageRect)), ...protectRects]
  let best = null
  for (const c of candidates) {
    const { width, height } = c
    const rect = { left: c.left, top: c.top, right: c.left + width, bottom: c.top + height }
    const fits = rect.left >= MARGIN_PX - 0.5 && rect.right <= stageRect.width - MARGIN_PX + 0.5 && rect.top >= 0 && rect.bottom <= stageRect.height
    if (!fits) continue
    const covered = protectedRects.reduce((sum, p) => sum + overlapArea(rect, p), 0)
    const distance = Math.hypot(c.left + width / 2 - ax, c.top + height / 2 - ay)
    const score = (covered > 0 ? 1e7 + covered : 0) + distance
    if (!best || score < best.score) best = { ...c, score }
  }
  if (!best) {
    const { width, height } = sizes[0]
    best = { side: 'center', width, height, left: clamp(ax - width / 2, MARGIN_PX, stageRect.width - width - MARGIN_PX), top: clamp(ay - height / 2, 0, stageRect.height - height) }
  }

  const { width, height } = best
  let arrow = null
  if (anchor && best.side !== 'center') {
    if (best.side === 'below' || best.side === 'above') {
      arrow = { edge: best.side === 'below' ? 'top' : 'bottom', offset: clamp(ax - best.left, ARROW_INSET_PX, width - ARROW_INSET_PX) }
    } else {
      arrow = { edge: best.side === 'left' ? 'right' : 'left', offset: clamp(ay - best.top, ARROW_INSET_PX, height - ARROW_INSET_PX) }
    }
  }
  return { left: best.left, top: best.top, width, height, side: best.side, arrow }
}
