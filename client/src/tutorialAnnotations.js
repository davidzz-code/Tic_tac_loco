// Geometry for the guided game's green annotations (rings, arrows, lines),
// in the same visual language as the screenshots in "How to play".
//
// Specs per item (b = sub-board index, s = cell index):
//   { ring: { cell: [b, s] } } | { ring: { board: b } }
//   { arrow: { from: { cell | board }, to: { cell | board } } }
//   { line: { from: { cell | board }, to: { cell | board } } }   dashed preview
//   { ban: { board: b } }                                         "can't play here" sign
// Items are drawn in order, so a ring → arrow → ring reads as "this sends you there".

const CELL_RING = 0.62 // ring radius / cell size
const BOARD_RING = 0.56 // ring radius / sub-board size (small enough not to clip at the screen edge)
const ARROW_GAP_PX = 3
const MIN_ARROW_PX = 14

function rel(el, stageRect) {
  const r = el.getBoundingClientRect()
  return { x: r.left - stageRect.left, y: r.top - stageRect.top, w: r.width, h: r.height }
}

// Centre and ring radius of a cell or a sub-board. Cells of a won sub-board no
// longer exist in the DOM, so their position is derived from the sub-board.
function locate(stage, stageRect, target) {
  if (target.board !== undefined) {
    const r = rel(stage.querySelector(`[data-subboard="${target.board}"]`), stageRect)
    return { cx: r.x + r.w / 2, cy: r.y + r.h / 2, radius: r.w * BOARD_RING }
  }
  const [b, s] = target.cell
  const cellEl = stage.querySelector(`[data-cell="${b}-${s}"]`)
  if (cellEl) {
    const r = rel(cellEl, stageRect)
    return { cx: r.x + r.w / 2, cy: r.y + r.h / 2, radius: r.w * CELL_RING }
  }
  const r = rel(stage.querySelector(`[data-subboard="${b}"]`), stageRect)
  const size = r.w / 3
  return { cx: r.x + size * ((s % 3) + 0.5), cy: r.y + size * (Math.floor(s / 3) + 0.5), radius: size * CELL_RING }
}

const box = (x1, y1, x2, y2, pad) => ({ left: Math.min(x1, x2) - pad, top: Math.min(y1, y2) - pad, right: Math.max(x1, x2) + pad, bottom: Math.max(y1, y2) + pad })

// Returns { items, rects }: drawable items in stage pixels, and their bounding
// boxes (for the coach bubble to avoid).
export function layoutAnnotations(stage, specs) {
  const stageRect = stage.getBoundingClientRect()
  const items = []
  const rects = []
  for (const spec of specs) {
    if (spec.ring) {
      const { cx, cy, radius } = locate(stage, stageRect, spec.ring)
      items.push({ type: 'ring', cx, cy, r: radius })
      rects.push(box(cx - radius, cy - radius, cx + radius, cy + radius, 2))
    } else if (spec.ban) {
      const { cx, cy, radius } = locate(stage, stageRect, spec.ban)
      const r = radius * 0.35
      items.push({ type: 'ban', cx, cy, r })
      rects.push(box(cx - r, cy - r, cx + r, cy + r, 2))
    } else if (spec.arrow || spec.line) {
      const { from, to } = spec.arrow || spec.line
      const a = locate(stage, stageRect, from)
      const b = locate(stage, stageRect, to)
      const dx = b.cx - a.cx
      const dy = b.cy - a.cy
      const len = Math.hypot(dx, dy) || 1
      const ux = dx / len
      const uy = dy / len
      if (spec.line) {
        items.push({ type: 'line', x1: a.cx, y1: a.cy, x2: b.cx, y2: b.cy })
        rects.push(box(a.cx, a.cy, b.cx, b.cy, 3))
        continue
      }
      // From the edge of the source ring to the edge of the target ring.
      const x1 = a.cx + ux * (a.radius + ARROW_GAP_PX)
      const y1 = a.cy + uy * (a.radius + ARROW_GAP_PX)
      const x2 = b.cx - ux * (b.radius + ARROW_GAP_PX)
      const y2 = b.cy - uy * (b.radius + ARROW_GAP_PX)
      if (Math.hypot(x2 - x1, y2 - y1) < MIN_ARROW_PX) continue
      items.push({ type: 'arrow', x1, y1, x2, y2, angle: Math.atan2(uy, ux) })
      rects.push(box(x1, y1, x2, y2, 6))
    }
  }
  return { items, rects }
}
