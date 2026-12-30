import { toAvatar } from '../avatar'
import { PALETTE } from '../palette'

// Draws an avatar (see avatar.js) on the hand-drawn head, like the logo's pencil line.
// viewBox 120×120: the face sits around (60, 64); every part is drawn for that one head.
const INK = '#1a1a1a'
const line = { fill: 'none', stroke: INK, strokeWidth: 4 }
const outlined = { stroke: INK, strokeWidth: 3 }

function Ears({ type, color }) {
  switch (type) {
    case 'cat':
      return (
        <>
          <path d="M27 56 L29 7 L59 33 Z M93 56 L91 7 L61 33 Z" fill={color} {...outlined} />
          <path d="M34 40 L35 19 L50 32 Z M86 40 L85 19 L70 32 Z" fill="#f9a8d4" />
        </>
      )
    case 'bear':
      return (
        <>
          <circle cx="30" cy="34" r="14" fill={color} {...outlined} />
          <circle cx="90" cy="34" r="14" fill={color} {...outlined} />
          <circle cx="30" cy="34" r="6" fill={INK} opacity="0.25" />
          <circle cx="90" cy="34" r="6" fill={INK} opacity="0.25" />
        </>
      )
    case 'bunny':
      return (
        <>
          <ellipse cx="44" cy="20" rx="9" ry="22" transform="rotate(-10 44 20)" fill={color} {...outlined} />
          <ellipse cx="76" cy="20" rx="9" ry="22" transform="rotate(10 76 20)" fill={color} {...outlined} />
          <ellipse cx="44" cy="22" rx="4" ry="14" transform="rotate(-10 44 22)" fill="#f9a8d4" />
          <ellipse cx="76" cy="22" rx="4" ry="14" transform="rotate(10 76 22)" fill="#f9a8d4" />
        </>
      )
    case 'horns':
      return <path d="M36 36 Q26 20 34 8 Q38 22 48 30 Z M84 36 Q94 20 86 8 Q82 22 72 30 Z" fill="#b91c1c" {...outlined} />
    default:
      return null
  }
}

function Eyes({ type }) {
  switch (type) {
    case 'happy':
      return <path d="M39 60 Q46 50 53 60 M67 60 Q74 50 81 60" {...line} />
    case 'shiny':
      return (
        <>
          <circle cx="46" cy="58" r="9" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <circle cx="74" cy="58" r="9" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <circle cx="47" cy="59" r="5.5" fill={INK} />
          <circle cx="75" cy="59" r="5.5" fill={INK} />
          <circle cx="49" cy="56" r="2" fill="#fff" />
          <circle cx="77" cy="56" r="2" fill="#fff" />
        </>
      )
    case 'shades':
      return (
        <>
          <path d="M32 52 H56 Q57 66 45 66 Q33 66 32 52 Z M64 52 H88 Q87 66 75 66 Q63 66 64 52 Z" fill="#111" stroke={INK} strokeWidth="2.5" />
          <path d="M56 54 Q60 51 64 54 M28 52 H92" fill="none" stroke={INK} strokeWidth="3" />
          <path d="M37 56 L42 61 M69 56 L74 61" stroke="#fff" strokeWidth="2" opacity="0.6" />
        </>
      )
    case 'angry':
      return (
        <>
          <circle cx="46" cy="60" r="5" fill={INK} />
          <circle cx="74" cy="60" r="5" fill={INK} />
          <path d="M37 47 L54 53 M83 47 L66 53" stroke={INK} strokeWidth="4" />
        </>
      )
    case 'sleepy':
      return <path d="M39 57 Q46 64 53 57 M67 57 Q74 64 81 57" {...line} />
    case 'wink':
      return (
        <>
          <circle cx="46" cy="58" r="5" fill={INK} />
          <path d="M67 60 Q74 50 81 60" {...line} />
        </>
      )
    case 'x':
      return <path d="M40 52 L52 64 M52 52 L40 64 M68 52 L80 64 M80 52 L68 64" stroke={PALETTE.x} strokeWidth="4.5" />
    case 'ring':
      return (
        <>
          <circle cx="46" cy="58" r="6.5" fill="none" stroke={PALETTE.o} strokeWidth="4" />
          <circle cx="74" cy="58" r="6.5" fill="none" stroke={PALETTE.o} strokeWidth="4" />
        </>
      )
    case 'hash':
      return <path d="M42 52 L41 66 M50 52 L49 66 M38 56 H54 M37 63 H53 M70 52 L69 66 M78 52 L77 66 M66 56 H82 M65 63 H81" stroke="#92400e" strokeWidth="3" />
    default:
      return (
        <>
          <circle cx="46" cy="58" r="5" fill={INK} />
          <circle cx="74" cy="58" r="5" fill={INK} />
        </>
      )
  }
}

function Mouth({ type }) {
  switch (type) {
    case 'grin':
      return (
        <>
          <path d="M45 77 Q60 99 75 77 Z" fill={INK} stroke={INK} strokeWidth="3" />
          <ellipse cx="60" cy="88" rx="7" ry="4" fill="#fb7185" />
        </>
      )
    case 'tongue':
      return (
        <>
          <path d="M68 87 Q70 98 63 97 Q57 96 60 87 Z" fill="#fb7185" stroke={INK} strokeWidth="2.5" />
          <path d="M46 80 Q60 90 74 80" {...line} />
        </>
      )
    case 'o':
      return <ellipse cx="60" cy="84" rx="6" ry="7" fill={INK} />
    case 'flat':
      return <path d="M50 84 H70" stroke={INK} strokeWidth="4" />
    case 'teeth':
      return (
        <>
          <rect x="47" y="77" width="26" height="12" rx="5" fill="#fff" stroke={INK} strokeWidth="3" />
          <path d="M60 78 V88 M47 83 H73" stroke={INK} strokeWidth="2" />
        </>
      )
    case 'ring':
      return <circle cx="60" cy="84" r="7.5" fill={INK} stroke={PALETTE.o} strokeWidth="4" />
    default:
      return <path d="M48 79 Q60 91 72 79" {...line} />
  }
}

function Extra({ type }) {
  switch (type) {
    case 'blush':
      return (
        <>
          <ellipse cx="36" cy="74" rx="8" ry="5" fill="#fb7185" opacity="0.55" />
          <ellipse cx="84" cy="74" rx="8" ry="5" fill="#fb7185" opacity="0.55" />
        </>
      )
    case 'freckles':
      return (
        <g fill="#7c2d12" opacity="0.55">
          <circle cx="34" cy="72" r="1.8" /><circle cx="40" cy="76" r="1.8" /><circle cx="36" cy="79" r="1.8" />
          <circle cx="86" cy="72" r="1.8" /><circle cx="80" cy="76" r="1.8" /><circle cx="84" cy="79" r="1.8" />
        </g>
      )
    default:
      return null
  }
}

function Top({ type }) {
  switch (type) {
    case 'cap':
      return (
        <>
          <path d="M22 48 C22 25 38 12 60 12 C82 12 98 25 98 48 Z" fill="#1f2937" {...outlined} />
          <circle cx="60" cy="12" r="3.5" fill="#1f2937" stroke={INK} strokeWidth="2" />
          <path d="M55 24 L65 34 M65 24 L55 34" stroke={PALETTE.x} strokeWidth="3.5" />
          <path d="M16 48 Q60 63 104 48 Q104 43 98 43 Q60 54 22 43 Q16 43 16 48 Z" fill="#111827" {...outlined} />
        </>
      )
    case 'beanie':
      return (
        <>
          <path d="M22 44 Q24 8 60 8 Q96 8 98 44 Z" fill={PALETTE.x} {...outlined} />
          <rect x="18" y="38" width="84" height="12" rx="6" fill="#f5f5f4" {...outlined} />
          <circle cx="60" cy="8" r="7" fill="#f5f5f4" {...outlined} />
        </>
      )
    case 'crown':
      return (
        <>
          <path d="M34 34 L40 12 L50 26 L60 8 L70 26 L80 12 L86 34 Z" fill="#eab308" stroke="#a16207" strokeWidth="3" />
          <circle cx="60" cy="25" r="3.5" fill={PALETTE.x} />
        </>
      )
    case 'party':
      return (
        <>
          <path d="M62 30 L80 0 L90 34 Z" fill="#a855f7" {...outlined} />
          <path d="M70 18 L86 22 M66 26 L88 30" stroke="#facc15" strokeWidth="3" />
          <circle cx="80" cy="2" r="5" fill="#facc15" stroke={INK} strokeWidth="2.5" />
        </>
      )
    case 'spikes':
      return (
        <>
          <path d="M18 57 C17 45 21 35 27 29 L24 12 L39 22 L45 4 L56 18 L64 2 L71 18 L81 5 L85 24 L98 15 L95 32 C100 39 103 48 102 57 Q93 47 83 49 Q73 42 62 47 Q52 42 41 48 Q29 45 18 57 Z" fill={INK} stroke={INK} strokeWidth="2" />
          <path d="M34 34 Q46 28 58 30 M66 30 Q78 28 88 34" fill="none" stroke="#4b5563" strokeWidth="2" opacity="0.8" />
        </>
      )
    case 'bow':
      return (
        <>
          <path d="M76 24 L62 14 L64 34 Z M76 24 L92 14 L90 34 Z" fill="#ec4899" {...outlined} />
          <circle cx="76" cy="24" r="5" fill="#f9a8d4" stroke={INK} strokeWidth="2.5" />
        </>
      )
    default:
      return null
  }
}

export default function AvatarArt({ avatar, size = 48, className = '', title }) {
  const { color, ears, eyes, mouth, top, extra } = toAvatar(avatar)
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <g strokeLinecap="round" strokeLinejoin="round">
        <Ears type={ears} color={color} />
        <path d="M60 23 C85 21 101 39 100 63 C99 89 82 105 58 104 C33 103 19 86 20 62 C21 38 36 24 60 23 Z" fill={color} stroke={INK} strokeWidth="3.5" />
        <path d="M57 21 C81 18 104 36 102 61 C100 86 85 101 61 103" fill="none" stroke={INK} strokeWidth="1.6" opacity="0.55" />
        <Extra type={extra} />
        <Eyes type={eyes} />
        {extra === 'mustache' && <path d="M42 74 Q51 66 60 73 Q69 66 78 74 Q70 80 60 76 Q50 80 42 74 Z" fill="#3f2a1d" />}
        <Mouth type={mouth} />
        <Top type={top} />
      </g>
    </svg>
  )
}
