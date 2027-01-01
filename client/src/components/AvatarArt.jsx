import { toCharacter } from '../characters'
import { PALETTE } from '../palette'

// Draws a character (characters.js): white geometric line art, like the app icon, with one
// detail in `color` (the colour its player plays with). viewBox 120×120.
const WHITE = '#f5f5f5'

function Character({ id, color }) {
  switch (id) {
    case 'aro':
      return (
        <>
          <circle cx="60" cy="62" r="38" />
          <path d="M41 58 Q46 52 51 58 M69 58 Q74 52 79 58" />
          <circle cx="38" cy="71" r="5" stroke={color} strokeWidth="4" />
          <circle cx="82" cy="71" r="5" stroke={color} strokeWidth="4" />
          <path d="M50 74 Q60 84 70 74" />
        </>
      )
    case 'flequi':
      return (
        <>
          <rect x="22" y="30" width="76" height="70" rx="26" />
          <path d="M40 18 L46 36 M56 15 L60 35 M72 17 L72 36" stroke={color} strokeWidth="5.5" />
          <circle cx="46" cy="63" r="4.5" fill={WHITE} stroke="none" />
          <circle cx="74" cy="63" r="4.5" fill={WHITE} stroke="none" />
          <circle cx="60" cy="82" r="4.5" strokeWidth="5" />
          <path d="M31 74 L37 74 M83 74 L89 74" stroke={color} strokeWidth="5" />
        </>
      )
    case 'corona':
      return (
        <>
          <circle cx="60" cy="68" r="34" />
          {/* The crown is gold for everyone: it marks who beat the hard AI. */}
          <path d="M38 34 L38 14 L49 25 L60 10 L71 25 L82 14 L82 34 Z" stroke={PALETTE.gold} strokeWidth="5.5" />
          <path
            d="M46 54 L48.5 60.5 L55 63 L48.5 65.5 L46 72 L43.5 65.5 L37 63 L43.5 60.5 Z M74 54 L76.5 60.5 L83 63 L76.5 65.5 L74 72 L71.5 65.5 L65 63 L71.5 60.5 Z"
            fill={color}
            stroke="none"
          />
          <path d="M52 83 Q60 89 68 83" />
        </>
      )
    case 'chispa':
      return (
        <>
          <rect x="24" y="32" width="72" height="68" rx="22" />
          <path d="M66 4 L54 18 L64 18 L54 32" stroke={color} strokeWidth="5.5" />
          <circle cx="46" cy="63" r="8" strokeWidth="5" />
          <circle cx="74" cy="63" r="8" strokeWidth="5" />
          <circle cx="47" cy="64" r="3" fill={WHITE} stroke="none" />
          <circle cx="75" cy="64" r="3" fill={WHITE} stroke="none" />
          <path d="M47 83 Q60 93 73 83" />
        </>
      )
    case 'trota':
      return (
        <>
          <circle cx="60" cy="66" r="34" />
          <path d="M24 62 Q24 22 60 22 Q96 22 96 62" stroke={color} />
          <rect x="16" y="54" width="13" height="24" rx="6" fill={color} stroke="none" />
          <rect x="91" y="54" width="13" height="24" rx="6" fill={color} stroke="none" />
          <path d="M41 56 L51 66 M51 56 L41 66" strokeWidth="5" strokeLinecap="butt" />
          <circle cx="74" cy="61" r="5.5" strokeWidth="5" />
          <path d="M50 81 Q60 88 70 81" />
        </>
      )
    default: // cruz
      return (
        <>
          <rect x="22" y="24" width="76" height="76" rx="24" />
          <path d="M39 51 L51 63 M51 51 L39 63 M69 51 L81 63 M81 51 L69 63" stroke={color} strokeWidth="5.5" strokeLinecap="butt" />
          <path d="M51 82 L69 82" />
        </>
      )
  }
}

export default function AvatarArt({ avatar, color = PALETTE.x, size = 48, className = '', title }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      stroke={WHITE}
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <Character id={toCharacter(avatar)} color={color} />
    </svg>
  )
}
