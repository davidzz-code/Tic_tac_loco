import { describe, it, expect, beforeEach } from 'vitest'
import { loadProfile, saveProfile, suggestName, cleanName, NAME_MAX } from './profile'
import { CHARACTERS, DEFAULT_CHARACTER } from './characters'
import { DEFAULT_COLORS } from './colors'

describe('profile', () => {
  beforeEach(() => window.localStorage.clear())

  it('creates and saves a profile with a suggested name and a free character on the first visit', () => {
    const profile = loadProfile('es', () => 0)
    expect(profile.name).toBe('Zorro Loco')
    expect(['cruz', 'aro', 'flequi']).toContain(profile.avatar)
    expect(profile.colors).toEqual(DEFAULT_COLORS)
    expect(profile.confirmed).toBe(false)
    expect(loadProfile('es', () => 0.99)).toEqual(profile)
  })

  it('suggests names in the current language, with Spanish agreement', () => {
    expect(suggestName('en', () => 0)).toBe('Crazy Fox')
    const sequence = [0.25, 0] // animal: Rana, adjective: Loco
    expect(suggestName('es', () => sequence.shift())).toBe('Rana Loca')
  })

  it('repairs corrupted or invalid saved data', () => {
    window.localStorage.setItem('profile-v1', '{not json')
    expect(CHARACTERS).toContain(loadProfile().avatar)

    window.localStorage.setItem('profile-v1', JSON.stringify({ name: '   ', avatar: 'lasers', colors: { main: 'gold', second: 1 }, confirmed: 'yes' }))
    expect(loadProfile('es', () => 0)).toEqual({ name: 'Zorro Loco', avatar: DEFAULT_CHARACTER, colors: DEFAULT_COLORS, confirmed: false })
  })

  it('turns an avatar from before the characters (emoji or parts) into the default character', () => {
    window.localStorage.setItem('profile-v1', JSON.stringify({ name: 'Ana', avatar: { eyes: 'x', top: 'crown' }, confirmed: true }))
    const profile = loadProfile()
    expect(profile).toEqual({ name: 'Ana', avatar: DEFAULT_CHARACTER, colors: DEFAULT_COLORS, confirmed: true })
    expect(JSON.parse(window.localStorage.getItem('profile-v1')).avatar).toBe(DEFAULT_CHARACTER)
    window.localStorage.setItem('profile-v1', JSON.stringify({ name: 'Ana', avatar: 'fox' }))
    expect(loadProfile().avatar).toBe(DEFAULT_CHARACTER)
  })

  it('cleans names: trims, collapses spaces and caps the length', () => {
    expect(cleanName('  Ana   la  Rápida ')).toBe('Ana la Rápida')
    expect(cleanName('x'.repeat(40))).toHaveLength(NAME_MAX)
  })

  it('saves edits', () => {
    saveProfile({ name: ' Pulpo Veloz ', avatar: 'corona', colors: { main: 'violeta', second: 'menta' }, confirmed: true })
    expect(loadProfile()).toEqual({ name: 'Pulpo Veloz', avatar: 'corona', colors: { main: 'violeta', second: 'menta' }, confirmed: true })
  })
})

describe('player id', () => {
  beforeEach(() => window.localStorage.clear())

  it('is created once and then kept', async () => {
    const { getPlayerId } = await import('./profile')
    const id = getPlayerId()
    expect(id).toMatch(/^[A-Za-z0-9-]{8,64}$/)
    expect(getPlayerId()).toBe(id)
  })
})
