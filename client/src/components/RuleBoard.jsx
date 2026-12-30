import { PALETTE } from '../palette'

// Static ultimate board for the "How to play" slides, drawn from a scene
// (see ruleScenes.js) so it always matches the current look.
// viewBox 300×300: each small board is a 100×100 square, each cell ~26.7.
const BOARD = 100
const PAD = 10
const CELL = (BOARD - PAD * 2) / 3
const ANNO = '#ffffff'

const boardOrigin = (b) => [(b % 3) * BOARD, Math.floor(b / 3) * BOARD]
const cellCenter = (b, c) => {
  const [x, y] = boardOrigin(b)
  return [x + PAD + (c % 3 + 0.5) * CELL, y + PAD + (Math.floor(c / 3) + 0.5) * CELL]
}
const boardCenter = (b) => boardOrigin(b).map((v) => v + BOARD / 2)

function Glyph({ value, cx, cy, size, width, opacity = 1 }) {
  const h = size / 2
  return value === 'X' ? (
    <path d={`M${cx - h} ${cy - h} L${cx + h} ${cy + h} M${cx + h} ${cy - h} L${cx - h} ${cy + h}`} stroke={PALETTE.x} strokeWidth={width} opacity={opacity} />
  ) : (
    <circle cx={cx} cy={cy} r={h} stroke={PALETTE.o} strokeWidth={width} opacity={opacity} />
  )
}

// A point is { board, cell? }: a cell centre, or the board centre without a cell.
const pointOf = ({ board, cell }) => (cell === undefined ? boardCenter(board) : cellCenter(board, cell))
const radiusOf = ({ cell }) => (cell === undefined ? 46 : 11)

function Arrow({ from, to }) {
  const [x1, y1] = pointOf(from)
  const [x2, y2] = pointOf(to)
  const len = Math.hypot(x2 - x1, y2 - y1)
  const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len]
  // Start outside the source ring and stop at the target ring.
  const [sx, sy] = [x1 + ux * (radiusOf(from) + 3), y1 + uy * (radiusOf(from) + 3)]
  const end = radiusOf(to) + 3
  const [ex, ey] = [x2 - ux * end, y2 - uy * end]
  const [bx, by] = [ex - ux * 9, ey - uy * 9]
  return (
    <g>
      <line x1={sx} y1={sy} x2={bx} y2={by} stroke={ANNO} strokeWidth="3" />
      <polygon points={`${ex},${ey} ${bx - uy * 6},${by + ux * 6} ${bx + uy * 6},${by - ux * 6}`} fill={ANNO} />
    </g>
  )
}

export default function RuleBoard({ scene, label, className = '' }) {
  const { marks = {}, won = {}, active = [], rings = [], arrows = [] } = scene
  const isActive = (b) => active.includes(b)
  // The move a ring points at stays bright even on a dimmed board.
  const isRinged = (b, c) => rings.some((r) => r.board === b && r.cell === c)

  return (
    <svg viewBox="-6 -6 312 312" className={className} role="img" aria-label={label}>
      <rect x="-6" y="-6" width="312" height="312" rx="18" fill="#141414" />
      <g fill="none" strokeLinecap="butt">
        {Array.from({ length: 9 }, (_, b) => {
          const [x, y] = boardOrigin(b)
          if (won[b]) return <Glyph key={b} value={won[b]} cx={x + BOARD / 2} cy={y + BOARD / 2} size={56} width={9} />
          const line = isActive(b) ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.18)'
          return (
            <g key={b}>
              {[1, 2].map((i) => (
                <g key={i} stroke={line} strokeWidth="1.5">
                  <line x1={x + PAD + i * CELL} y1={y + PAD} x2={x + PAD + i * CELL} y2={y + BOARD - PAD} />
                  <line x1={x + PAD} y1={y + PAD + i * CELL} x2={x + BOARD - PAD} y2={y + PAD + i * CELL} />
                </g>
              ))}
              {Array.from({ length: 9 }, (_, c) => {
                const value = marks[b]?.[c]
                if (value !== 'X' && value !== 'O') return null
                const [cx, cy] = cellCenter(b, c)
                return <Glyph key={c} value={value} cx={cx} cy={cy} size={13} width={3} opacity={isActive(b) || isRinged(b, c) || !active.length ? 1 : 0.35} />
              })}
            </g>
          )
        })}
        <g stroke={PALETTE.gold} strokeWidth="4">
          <line x1="100" y1="0" x2="100" y2="300" />
          <line x1="200" y1="0" x2="200" y2="300" />
          <line x1="0" y1="100" x2="300" y2="100" />
          <line x1="0" y1="200" x2="300" y2="200" />
        </g>
        {rings.map((r, i) => {
          const [cx, cy] = pointOf(r)
          return <circle key={i} cx={cx} cy={cy} r={radiusOf(r)} stroke={ANNO} strokeWidth="3" />
        })}
      </g>
      {arrows.map((a, i) => <Arrow key={i} {...a} />)}
    </svg>
  )
}
