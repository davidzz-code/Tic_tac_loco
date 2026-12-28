import { describe, it, expect, vi, afterEach } from 'vitest'
import { TURNS } from './constants'
import { createChessClock, formatClock } from './chessClock'

const X = TURNS.X
const O = TURNS.O
let now = 0
vi.spyOn(performance, 'now').mockImplementation(() => now)
afterEach(() => { now = 0 })

describe('createChessClock', () => {
  it('only the running player loses time', () => {
    const clock = createChessClock({ baseMs: 60_000, incrementMs: 1000 })
    clock.start(X)
    now = 5000
    expect(clock.remaining(X)).toBe(55_000)
    expect(clock.remaining(O)).toBe(60_000)
  })

  it('adds the increment after a move and hands over the turn', () => {
    const clock = createChessClock({ baseMs: 60_000, incrementMs: 2000 })
    clock.start(X)
    now = 10_000
    clock.moveMade(X)
    expect(clock.running()).toBeNull()
    expect(clock.remaining(X)).toBe(52_000)
    clock.start(O)
    now = 13_000
    expect(clock.remaining(O)).toBe(57_000)
    expect(clock.remaining(X)).toBe(52_000)
  })

  it('never goes below zero and restores a saved state', () => {
    const clock = createChessClock({ baseMs: 1000, incrementMs: 0 }, { [X]: 400, [O]: 900 })
    clock.start(X)
    now = 5000
    expect(clock.remaining(X)).toBe(0)
    expect(clock.snapshot()).toEqual({ [X]: 0, [O]: 900 })
  })

  it('stop freezes the time', () => {
    const clock = createChessClock({ baseMs: 60_000, incrementMs: 0 })
    clock.start(O)
    now = 1000
    clock.stop()
    now = 9000
    expect(clock.remaining(O)).toBe(59_000)
  })
})

describe('formatClock', () => {
  it('shows tenths under ten seconds', () => {
    expect(formatClock(9400)).toBe('0:09.4')
    expect(formatClock(0)).toBe('0:00.0')
    expect(formatClock(65_000)).toBe('1:05')
    expect(formatClock(179_001)).toBe('3:00')
  })
})
