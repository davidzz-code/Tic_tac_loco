import { describe, it, expect, beforeEach } from 'vitest'
import { loadProfile, saveProfile, suggestName, cleanName, NAME_MAX, AVATARS } from './profile'

describe('profile', () => {
  beforeEach(() => window.localStorage.clear())

  it('creates and saves a suggested profile on the first visit', () => {
    const profile = loadProfile('es', () => 0)
    expect(profile).toEqual({ name: 'Zorro Loco', avatar: 'fox', confirmed: false })
    expect(loadProfile('es', () => 0.99)).toEqual(profile)
  })

  it('suggests names in the current language, with Spanish agreement', () => {
    expect(suggestName('owl', 'en', () => 0)).toBe('Crazy Owl')
    expect(suggestName('frog', 'es', () => 0)).toBe('Rana Loca')
  })

  it('repairs corrupted or invalid saved data', () => {
    window.localStorage.setItem('profile-v1', '{not json')
    expect(AVATARS.map((a) => a.id)).toContain(loadProfile().avatar)

    window.localStorage.setItem('profile-v1', JSON.stringify({ name: '   ', avatar: 'dragon', confirmed: 'yes' }))
    const repaired = loadProfile('es', () => 0)
    expect(repaired).toEqual({ name: 'Zorro Loco', avatar: 'fox', confirmed: false })
  })

  it('cleans names: trims, collapses spaces and caps the length', () => {
    expect(cleanName('  Ana   la  Rápida ')).toBe('Ana la Rápida')
    expect(cleanName('x'.repeat(40))).toHaveLength(NAME_MAX)
  })

  it('saves edits', () => {
    saveProfile({ name: ' Pulpo Veloz ', avatar: 'octopus', confirmed: true })
    expect(loadProfile()).toEqual({ name: 'Pulpo Veloz', avatar: 'octopus', confirmed: true })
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
