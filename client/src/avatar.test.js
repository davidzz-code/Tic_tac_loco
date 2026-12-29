import { describe, it, expect } from 'vitest'
import { PARTS, PART_KEYS, DEFAULT_AVATAR, randomAvatar, toAvatar, sameAvatar } from './avatar'

const isValid = (avatar) => PART_KEYS.every((key) => PARTS[key].includes(avatar[key]))

describe('avatar', () => {
  it('builds random avatars from valid parts only', () => {
    for (let i = 0; i < 50; i++) expect(isValid(randomAvatar())).toBe(true)
  })

  it('repairs unknown or missing parts', () => {
    expect(toAvatar({ color: 'red', eyes: 'x', top: '<script>' })).toEqual({ ...DEFAULT_AVATAR, eyes: 'x' })
    expect(toAvatar(null)).toEqual(DEFAULT_AVATAR)
    expect(toAvatar(42)).toEqual(DEFAULT_AVATAR)
  })

  it('turns the old animal emojis into look-alikes', () => {
    const fox = toAvatar('fox')
    expect(isValid(fox)).toBe(true)
    expect(fox).toMatchObject({ ears: 'cat', color: '#fdba74' })
    expect(toAvatar('dragon')).toEqual(DEFAULT_AVATAR)
  })

  it('compares avatars by their parts', () => {
    expect(sameAvatar(DEFAULT_AVATAR, { ...DEFAULT_AVATAR })).toBe(true)
    expect(sameAvatar(DEFAULT_AVATAR, { ...DEFAULT_AVATAR, eyes: 'x' })).toBe(false)
  })
})
