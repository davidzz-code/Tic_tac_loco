// Local player profile: a name and an animal avatar, kept on this device.
// The first visit gets a suggested name built from the avatar ("Zorro Loco").

const KEY = 'profile-v1'
export const NAME_MAX = 16

export const AVATARS = [
  { id: 'fox', emoji: '🦊', es: 'Zorro', en: 'Fox' },
  { id: 'panda', emoji: '🐼', es: 'Panda', en: 'Panda' },
  { id: 'frog', emoji: '🐸', es: 'Rana', en: 'Frog' },
  { id: 'octopus', emoji: '🐙', es: 'Pulpo', en: 'Octopus' },
  { id: 'lion', emoji: '🦁', es: 'León', en: 'Lion' },
  { id: 'penguin', emoji: '🐧', es: 'Pingüino', en: 'Penguin' },
  { id: 'tiger', emoji: '🐯', es: 'Tigre', en: 'Tiger' },
  { id: 'owl', emoji: '🦉', es: 'Búho', en: 'Owl' },
  { id: 'koala', emoji: '🐨', es: 'Koala', en: 'Koala' },
  { id: 'monkey', emoji: '🐵', es: 'Mono', en: 'Monkey' },
]

// Adjectives that agree with every animal above (Spanish ones are gender-neutral or match the noun).
const ADJECTIVES = {
  es: ['Loco', 'Veloz', 'Astuto', 'Valiente', 'Feliz', 'Genial'],
  en: ['Crazy', 'Swift', 'Clever', 'Brave', 'Happy', 'Cool'],
}
// Spanish feminine nouns take the feminine form.
const FEMININE_ES = { Loco: 'Loca', Astuto: 'Astuta' }

const pick = (list, random) => list[Math.floor(random() * list.length)]

export function avatarById(id) {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0]
}

export function suggestName(avatarId, lang = 'es', random = Math.random) {
  const avatar = avatarById(avatarId)
  const words = ADJECTIVES[lang] ?? ADJECTIVES.es
  let adjective = pick(words, random)
  if (lang === 'en') return `${adjective} ${avatar.en}`
  if (avatar.id === 'frog') adjective = FEMININE_ES[adjective] ?? adjective
  return `${avatar.es} ${adjective}`
}

export function cleanName(name) {
  return String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX)
}

function newProfile(lang, random) {
  const avatar = pick(AVATARS, random).id
  return { name: suggestName(avatar, lang, random), avatar, confirmed: false }
}

// Reads the saved profile (or creates and saves a suggested one). Invalid fields are repaired.
export function loadProfile(lang = 'es', random = Math.random) {
  let saved = null
  try {
    saved = JSON.parse(window.localStorage.getItem(KEY))
  } catch {
    saved = null
  }
  if (!saved || typeof saved !== 'object') {
    const profile = newProfile(lang, random)
    saveProfile(profile)
    return profile
  }
  const avatar = AVATARS.some((a) => a.id === saved.avatar) ? saved.avatar : AVATARS[0].id
  const name = cleanName(saved.name) || suggestName(avatar, lang, random)
  return { name, avatar, confirmed: saved.confirmed === true }
}

export function saveProfile(profile) {
  const clean = { name: cleanName(profile.name), avatar: avatarById(profile.avatar).id, confirmed: profile.confirmed === true }
  window.localStorage.setItem(KEY, JSON.stringify(clean))
  return clean
}

// Stable anonymous id for this device: lets the server give a dropped player their seat back
// (and could later let an account adopt this profile).
const PLAYER_ID_KEY = 'player-id'

export function getPlayerId() {
  let id = window.localStorage.getItem(PLAYER_ID_KEY)
  if (!id || !/^[A-Za-z0-9-]{8,64}$/.test(id)) {
    id = globalThis.crypto?.randomUUID?.() ?? `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    window.localStorage.setItem(PLAYER_ID_KEY, id)
  }
  return id
}
