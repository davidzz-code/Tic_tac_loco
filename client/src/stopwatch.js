// Game-duration clock that can pause (e.g. while the app is in the background).
// It holds no React state, so the app doesn't re-render every second;
// GameClock polls it to show the time.
export function createStopwatch(initialMs = 0) {
  let accumulated = initialMs
  let startedAt = null
  return {
    start() {
      if (startedAt === null) startedAt = performance.now()
    },
    pause() {
      if (startedAt === null) return
      accumulated += performance.now() - startedAt
      startedAt = null
    },
    reset(toMs = 0) {
      accumulated = toMs
      startedAt = null
    },
    elapsed() {
      return accumulated + (startedAt === null ? 0 : performance.now() - startedAt)
    },
    isRunning() {
      return startedAt !== null
    },
  }
}

export function formatDuration(ms) {
  const totalSeconds = Math.floor(ms / 1000)
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`
}
