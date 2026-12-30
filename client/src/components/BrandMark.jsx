import { PALETTE } from '../palette'

// The app icon: ✕ ○ / ○ ✕ with thick, square-ended strokes on a black tile.
// Its stroke (7.5 / 120 of the tile) sets the weight of the title next to it.
export default function BrandMark({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="117" height="117" rx="27" fill="#000" stroke="rgba(255,255,255,0.16)" strokeWidth="3" />
      <g fill="none" strokeWidth="7.5" strokeLinecap="butt">
        <path d="M23 23 L53 53 M53 23 L23 53 M67 67 L97 97 M97 67 L67 97" stroke={PALETTE.x} />
        <circle cx="82" cy="38" r="15" stroke={PALETTE.o} />
        <circle cx="38" cy="82" r="15" stroke={PALETTE.o} />
      </g>
    </svg>
  )
}
