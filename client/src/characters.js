// Player characters: a small fixed set, three free and three earned (see unlocks.js).
// Each is drawn in white with one detail in the colour its player plays with (AvatarArt).
export const CHARACTERS = ['cruz', 'aro', 'flequi', 'corona', 'chispa', 'trota']
export const DEFAULT_CHARACTER = 'cruz'

// Any input (saved data, a rival's profile) -> a character id. Avatars from before the
// characters (an animal emoji id or an object of parts) become the default one.
export function toCharacter(value) {
  return CHARACTERS.includes(value) ? value : DEFAULT_CHARACTER
}
