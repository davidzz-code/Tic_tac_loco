// Colours a player's marks (and their character's detail) can take. Each player picks a main
// colour and a second one: every second colour stands out against every main one, so when two
// main colours clash the second player switches to their second colour.
// Nothing yellow or orange: the board grid is gold.
import { TURNS } from './constants'
import { PALETTE } from './palette'

// hex: the mark; light: the winning line over the marks; dark: the pencil's shading.
export const COLORS = {
  rojo: { hex: PALETTE.x, light: PALETTE.xLight, dark: PALETTE.xDark },
  rosa: { hex: '#ff5fa8', light: '#ffb3d4', dark: '#c2307a' },
  fucsia: { hex: '#d946ef', light: '#f0abfc', dark: '#a21caf' },
  azul: { hex: PALETTE.o, light: PALETTE.oLight, dark: PALETTE.oDark },
  violeta: { hex: '#8b7bff', light: '#c4bcff', dark: '#5b4bd6' },
  blanco: { hex: '#f5f5f5', light: '#ffffff', dark: '#a3a3a3' },
  menta: { hex: '#4ade80', light: '#a7f3c4', dark: '#16a34a' },
  esmeralda: { hex: '#10b981', light: '#6ee7b7', dark: '#047857' },
}

// 'clasico' = the original look: red when playing ✕, blue when playing ○.
export const MAIN_COLORS = ['clasico', 'rojo', 'rosa', 'fucsia', 'azul', 'violeta']
export const SECOND_COLORS = ['blanco', 'menta', 'esmeralda']
export const DEFAULT_COLORS = { main: 'clasico', second: 'blanco' }

const CLASSIC = { [TURNS.X]: 'rojo', [TURNS.O]: 'azul' }

// Main colours too alike to share a board (a colour always clashes with itself).
const CLASH_PAIRS = [['rojo', 'rosa'], ['rosa', 'fucsia'], ['fucsia', 'violeta'], ['azul', 'violeta'], ['rosa', 'violeta']]

export function clash(a, b) {
  return a === b || CLASH_PAIRS.some(([p, q]) => (p === a && q === b) || (p === b && q === a))
}

// Any input (saved data, a rival's profile) -> valid { main, second }.
export function toColors(value) {
  const main = MAIN_COLORS.includes(value?.main) ? value.main : DEFAULT_COLORS.main
  const second = SECOND_COLORS.includes(value?.second) ? value.second : DEFAULT_COLORS.second
  return { main, second }
}

// The colour id a player's main choice gives to `mark`.
export const mainColorFor = (colors, mark) => {
  const { main } = toColors(colors)
  return main === 'clasico' ? CLASSIC[mark] : main
}

// Colour id of each mark in a game. ✕ (who created the room, or the local player vs the AI)
// keeps their main colour; ○ switches to their second colour when the two clash. A side with no
// choices (the AI) plays classic, and falls back to white on a clash.
export function resolveMarkColors(xColors, oColors) {
  const x = mainColorFor(xColors, TURNS.X)
  let o = mainColorFor(oColors, TURNS.O)
  if (clash(x, o)) o = oColors ? toColors(oColors).second : 'blanco'
  return { [TURNS.X]: x, [TURNS.O]: o }
}

// What the marks use: { [mark]: { hex, light, dark } }.
export const markPalette = (ids) => ({ [TURNS.X]: COLORS[ids[TURNS.X]], [TURNS.O]: COLORS[ids[TURNS.O]] })

export const CLASSIC_MARKS = markPalette(CLASSIC)
