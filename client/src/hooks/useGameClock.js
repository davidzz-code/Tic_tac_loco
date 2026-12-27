import { useEffect, useState } from 'react'
import { createStopwatch } from '../stopwatch'

// Game duration clock (see stopwatch.js), paused while the app is in the background.
export function useGameClock(initialMs) {
  const [clock] = useState(() => createStopwatch(initialMs))

  useEffect(() => {
    let pausedByVisibility = false
    const onVisibilityChange = () => {
      if (document.hidden && clock.isRunning()) {
        clock.pause()
        pausedByVisibility = true
        // The app may be killed in the background: keep the clock of a saved local game exact.
        if (window.localStorage.getItem('board')) window.localStorage.setItem('game-elapsed', String(Math.round(clock.elapsed())))
      } else if (!document.hidden && pausedByVisibility) {
        clock.start()
        pausedByVisibility = false
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [clock])

  return clock
}
