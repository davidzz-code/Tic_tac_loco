// Local player profile, kept on this device: a name, a character (characters.js) and the colours of
// their marks (colors.js). The first visit gets a random free character and a suggested name ("Zorro Loco").
import { toCharacter } from './characters'
import { toColors, DEFAULT_COLORS } from './colors'
import { FREE } from './unlocks'

const KEY = 'profile-v1'
export const NAME_MAX = 16

// Suggested names: an animal plus an adjective.
const ANIMALS = [
  { es: 'Zorro', en: 'Fox' }, { es: 'Panda', en: 'Panda' }, { es: 'Rana', en: 'Frog', feminine: true },
  { es: 'Pulpo', en: 'Octopus' }, { es: 'León', en: 'Lion' }, { es: 'Pingüino', en: 'Penguin' },
  { es: 'Tigre', en: 'Tiger' }, { es: 'Búho', en: 'Owl' }, { es: 'Koala', en: 'Koala' }, { es: 'Mono', en: 'Monkey' },
]

// Adjectives that agree with every animal above (Spanish ones are gender-neutral or match the noun).
const ADJECTIVES = {
  es: ['Loco', 'Veloz', 'Astuto', 'Valiente', 'Feliz', 'Genial'],
  en: ['Crazy', 'Swift', 'Clever', 'Brave', 'Happy', 'Cool'],
}
// Spanish feminine nouns take the feminine form.
const FEMININE_ES = { Loco: 'Loca', Astuto: 'Astuta' }

const pick = (list, random) => list[Math.floor(random() * list.length)]

export function suggestName(lang = 'es', random = Math.random) {
  const animal = pick(ANIMALS, random)
  const adjective = pick(ADJECTIVES[lang] ?? ADJECTIVES.es, random)
  if (lang === 'en') return `${adjective} ${animal.en}`
  return `${animal.es} ${animal.feminine ? FEMININE_ES[adjective] ?? adjective : adjective}`
}

export function cleanName(name) {
  return String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX)
}

const FREE_CHARACTERS = FREE.filter((id) => toCharacter(id) === id)

function newProfile(lang, random) {
  return { name: suggestName(lang, random), avatar: pick(FREE_CHARACTERS, random), colors: DEFAULT_COLORS, confirmed: false }
}

// Reads the saved profile (or creates and saves a new one). Invalid fields are repaired;
// an avatar from before the characters (emoji id or parts) becomes the default character.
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
  const profile = { name: cleanName(saved.name) || suggestName(lang, random), avatar: toCharacter(saved.avatar), colors: toColors(saved.colors), confirmed: saved.confirmed === true }
  if (profile.avatar !== saved.avatar) saveProfile(profile)
  return profile
}

export function saveProfile(profile) {
  const clean = { name: cleanName(profile.name), avatar: toCharacter(profile.avatar), colors: toColors(profile.colors), confirmed: profile.confirmed === true }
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
