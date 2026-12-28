import { TURNS } from './constants'

// Chess-style clock for the timed mode: each player has their own time, only the
// player to move runs down, and every move adds an increment (Fischer).
// No React state: components poll it, like the stopwatch.
export function createChessClock({ baseMs, incrementMs }, saved) {
  const left = {
    [TURNS.X]: saved?.[TURNS.X] ?? baseMs,
    [TURNS.O]: saved?.[TURNS.O] ?? baseMs,
  }
  let running = null
  let since = 0

  const remaining = (mark) => Math.max(0, left[mark] - (running === mark ? performance.now() - since : 0))

  return {
    remaining,
    running: () => running,
    start(mark) {
      this.stop()
      if (!mark) return
      running = mark
      since = performance.now()
    },
    stop() {
      if (running === null) return
      left[running] = remaining(running)
      running = null
    },
    // The player who just moved: stop their time and add the increment.
    moveMade(mark) {
      if (running === mark) this.stop()
      left[mark] += incrementMs
    },
    snapshot: () => ({ [TURNS.X]: Math.round(remaining(TURNS.X)), [TURNS.O]: Math.round(remaining(TURNS.O)) }),
  }
}

// 0:09.4 under ten seconds (tenths matter then), m:ss otherwise.
export function formatClock(ms) {
  if (ms < 10_000) return `0:0${Math.floor(ms / 1000)}.${Math.floor((ms % 1000) / 100)}`
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
