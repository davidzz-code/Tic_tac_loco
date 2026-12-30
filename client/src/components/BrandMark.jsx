import { PALETTE } from '../palette'

// The app icon: ✕ ○ / ○ ✕ with thick, square-ended strokes on a black tile.
// Its stroke (7.5 / 120 of the tile) sets the weight of the title next to it.
export default function BrandMark({ size = 64, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="117" height="117" rx="27" fill="#000" stroke="rgba(255,255,255,0.16)" strokeWidth="3" />
      <g fill="none" strokeWidth="7.5" strokeLinecap="butt">
        <path d="M13 13 L55 55 M55 13 L13 55 M65 65 L107 107 M107 65 L65 107" stroke={PALETTE.x} />
        <circle cx="86" cy="34" r="19" stroke={PALETTE.o} />
        <circle cx="34" cy="86" r="19" stroke={PALETTE.o} />
      </g>
    </svg>
  )
}
