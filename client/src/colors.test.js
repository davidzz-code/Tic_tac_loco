import { describe, it, expect } from 'vitest'
import { TURNS } from './constants'
import { clash, toColors, mainColorFor, resolveMarkColors, MAIN_COLORS, SECOND_COLORS, DEFAULT_COLORS } from './colors'

const X = TURNS.X
const O = TURNS.O

describe('mark colours', () => {
  it('never lets a second colour clash with a main one', () => {
    for (const main of MAIN_COLORS.filter((c) => c !== 'clasico')) {
      for (const second of SECOND_COLORS) expect(clash(main, second)).toBe(false)
    }
  })

  it('knows which main colours clash', () => {
    expect(clash('rojo', 'rojo')).toBe(true)
    expect(clash('rosa', 'rojo')).toBe(true)
    expect(clash('azul', 'violeta')).toBe(true)
    expect(clash('rojo', 'azul')).toBe(false)
    expect(clash('fucsia', 'azul')).toBe(false)
  })

  it('repairs invalid choices', () => {
    expect(toColors(null)).toEqual(DEFAULT_COLORS)
    expect(toColors({ main: 'menta', second: 'rojo' })).toEqual(DEFAULT_COLORS)
    expect(toColors({ main: 'violeta', second: 'esmeralda' })).toEqual({ main: 'violeta', second: 'esmeralda' })
  })

  it('classic is red with ✕ and blue with ○', () => {
    expect(mainColorFor(DEFAULT_COLORS, X)).toBe('rojo')
    expect(mainColorFor(DEFAULT_COLORS, O)).toBe('azul')
    expect(mainColorFor({ main: 'rosa', second: 'blanco' }, O)).toBe('rosa')
  })

  it('keeps both main colours when they do not clash', () => {
    expect(resolveMarkColors(DEFAULT_COLORS, DEFAULT_COLORS)).toEqual({ [X]: 'rojo', [O]: 'azul' })
    expect(resolveMarkColors({ main: 'fucsia', second: 'blanco' }, { main: 'azul', second: 'menta' })).toEqual({ [X]: 'fucsia', [O]: 'azul' })
  })

  it('switches ○ to their second colour on a clash', () => {
    expect(resolveMarkColors({ main: 'rosa', second: 'blanco' }, { main: 'rojo', second: 'menta' })).toEqual({ [X]: 'rosa', [O]: 'menta' })
    // Classic ✕ is red: a pink ○ clashes with it.
    expect(resolveMarkColors(DEFAULT_COLORS, { main: 'rosa', second: 'esmeralda' })).toEqual({ [X]: 'rojo', [O]: 'esmeralda' })
  })

  it('a side with no choices (the AI, older clients) plays classic and falls back to white', () => {
    expect(resolveMarkColors({ main: 'fucsia', second: 'menta' }, null)).toEqual({ [X]: 'fucsia', [O]: 'azul' })
    expect(resolveMarkColors({ main: 'azul', second: 'menta' }, null)).toEqual({ [X]: 'azul', [O]: 'blanco' })
    expect(resolveMarkColors(null, { main: 'rojo', second: 'menta' })).toEqual({ [X]: 'rojo', [O]: 'menta' })
  })
})
