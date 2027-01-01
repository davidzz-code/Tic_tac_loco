import { TURNS } from '../constants'
import { PALETTE } from '../palette'

const COLORS = {
  [TURNS.X]: PALETTE.x,
  [TURNS.O]: PALETTE.o,
}

// 'butt' = crisp, geometric ends, like the app icon.
// Switch to 'round' for a pen/marker look.
const LINE_CAP = 'butt'

// Renders an X or O as an SVG that "draws itself" (stroke animation),
// like sketching on paper. `animate={false}` shows it fully drawn (static),
// used for the turn indicator.
export default function Mark({ value, animate = false, drawDelayMs = 0, className = '' }) {
  if (value !== TURNS.X && value !== TURNS.O) return null

  const isX = value === TURNS.X
  const stroke = COLORS[value]

  return (
    <svg
      viewBox="0 0 100 100"
      className={`w-[88%] h-[88%] overflow-visible ${className}`}
      fill="none"
      stroke={stroke}
      strokeWidth={isX ? 11 : 9}
      strokeLinecap={LINE_CAP}
      style={drawDelayMs ? { '--draw-delay': `${drawDelayMs}ms` } : undefined}
    >
      {isX ? (
        <>
          <line x1="16" y1="16" x2="84" y2="84" pathLength="1" className={animate ? 'mark-draw' : ''} />
          <line x1="84" y1="16" x2="16" y2="84" pathLength="1" className={animate ? 'mark-draw mark-x-2' : ''} />
        </>
      ) : (
        <circle cx="50" cy="50" r="36" pathLength="1" className={animate ? 'mark-draw mark-o' : ''} />
      )}
    </svg>
  )
}
