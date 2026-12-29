import { describe, it, expect, beforeEach } from 'vitest'
import { loadProfile, saveProfile, suggestName, cleanName, NAME_MAX } from './profile'
import { DEFAULT_AVATAR, PARTS, PART_KEYS } from './avatar'

const isAvatar = (a) => PART_KEYS.every((key) => PARTS[key].includes(a[key]))

describe('profile', () => {
  beforeEach(() => window.localStorage.clear())

  it('creates and saves a profile with a suggested name and a random avatar on the first visit', () => {
    const profile = loadProfile('es', () => 0)
    expect(profile.name).toBe('Zorro Loco')
    expect(isAvatar(profile.avatar)).toBe(true)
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
    expect(isAvatar(loadProfile().avatar)).toBe(true)

    window.localStorage.setItem('profile-v1', JSON.stringify({ name: '   ', avatar: { eyes: 'lasers' }, confirmed: 'yes' }))
    expect(loadProfile('es', () => 0)).toEqual({ name: 'Zorro Loco', avatar: DEFAULT_AVATAR, confirmed: false })
  })

  it('turns an old emoji avatar into parts and keeps the name', () => {
    window.localStorage.setItem('profile-v1', JSON.stringify({ name: 'Ana', avatar: 'fox', confirmed: true }))
    const profile = loadProfile()
    expect(profile.name).toBe('Ana')
    expect(profile.avatar).toMatchObject({ ears: 'cat' })
    expect(JSON.parse(window.localStorage.getItem('profile-v1')).avatar).toEqual(profile.avatar)
  })

  it('cleans names: trims, collapses spaces and caps the length', () => {
    expect(cleanName('  Ana   la  Rápida ')).toBe('Ana la Rápida')
    expect(cleanName('x'.repeat(40))).toHaveLength(NAME_MAX)
  })

  it('saves edits', () => {
    const avatar = { ...DEFAULT_AVATAR, eyes: 'x', top: 'crown' }
    saveProfile({ name: ' Pulpo Veloz ', avatar, confirmed: true })
    expect(loadProfile()).toEqual({ name: 'Pulpo Veloz', avatar, confirmed: true })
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
