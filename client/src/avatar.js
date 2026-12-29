// Avatars are built from parts on one hand-drawn head (see AvatarArt).
// An avatar is { color, ears, eyes, mouth, top, extra }, each an id from PARTS.

export const PARTS = {
  color: ['#f9a8d4', '#fca5a5', '#fdba74', '#fde047', '#86efac', '#5eead4', '#7dd3fc', '#c4b5fd', '#e5e7eb', '#94a3b8'],
  ears: ['none', 'cat', 'bear', 'bunny', 'horns'],
  eyes: ['dots', 'happy', 'shiny', 'shades', 'angry', 'sleepy', 'wink', 'x', 'ring', 'hash'],
  mouth: ['smile', 'grin', 'tongue', 'o', 'flat', 'teeth', 'ring'],
  top: ['none', 'cap', 'beanie', 'crown', 'party', 'spikes', 'bow'],
  extra: ['none', 'blush', 'mustache', 'freckles'],
}

// Editor tab order.
export const PART_KEYS = ['color', 'ears', 'eyes', 'mouth', 'top', 'extra']

export const DEFAULT_AVATAR = { color: '#fde047', ears: 'none', eyes: 'dots', mouth: 'smile', top: 'none', extra: 'none' }

const pick = (list, random) => list[Math.floor(random() * list.length)]

// Random avatar; "none" stays likely for the add-ons so most avatars aren't overloaded.
export function randomAvatar(random = Math.random) {
  const addOn = (list) => (random() < 0.45 ? 'none' : pick(list.slice(1), random))
  return {
    color: pick(PARTS.color, random),
    ears: addOn(PARTS.ears),
    eyes: pick(PARTS.eyes, random),
    mouth: pick(PARTS.mouth, random),
    top: addOn(PARTS.top),
    extra: addOn(PARTS.extra),
  }
}

// Earlier versions used animal emojis: each maps to a look-alike built from parts.
const LEGACY = {
  fox: { color: '#fdba74', ears: 'cat', eyes: 'dots', mouth: 'smile' },
  panda: { color: '#e5e7eb', ears: 'bear', eyes: 'sleepy', mouth: 'smile' },
  frog: { color: '#86efac', eyes: 'shiny', mouth: 'grin' },
  octopus: { color: '#f9a8d4', eyes: 'happy', mouth: 'o' },
  lion: { color: '#fde047', ears: 'bear', eyes: 'angry', mouth: 'teeth' },
  penguin: { color: '#94a3b8', eyes: 'dots', mouth: 'smile', top: 'beanie' },
  tiger: { color: '#fdba74', ears: 'cat', eyes: 'angry', mouth: 'grin' },
  owl: { color: '#c4b5fd', eyes: 'shiny', mouth: 'o' },
  koala: { color: '#94a3b8', ears: 'bear', eyes: 'sleepy', mouth: 'smile' },
  monkey: { color: '#fca5a5', ears: 'bear', eyes: 'wink', mouth: 'tongue' },
}

// Any input (saved data, a rival's profile, an old emoji id) -> a valid avatar.
export function toAvatar(value) {
  if (typeof value === 'string') return { ...DEFAULT_AVATAR, ...LEGACY[value] }
  const source = value && typeof value === 'object' ? value : {}
  const avatar = {}
  for (const key of PART_KEYS) avatar[key] = PARTS[key].includes(source[key]) ? source[key] : DEFAULT_AVATAR[key]
  return avatar
}

export const sameAvatar = (a, b) => PART_KEYS.every((key) => a[key] === b[key])
