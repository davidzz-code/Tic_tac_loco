import { useCallback, useEffect, useRef, useState } from 'react'
import { createChessClock } from '../chessClock'

const CHECK_MS = 100

// The timed mode's clock for the current game (null when the game has no clock).
// Pauses while the app is in the background and calls onTimeout(mark) once when
// the running player's time reaches zero.
export function useChessClock(onTimeout) {
  const [clock, setClock] = useState(null)
  const onTimeoutRef = useRef(onTimeout)
  onTimeoutRef.current = onTimeout

  // control: { baseMs, incrementMs } or null; saved: remaining times to restore.
  // Returns the new clock (or null) so the caller can start it right away.
  const reset = useCallback((control, saved) => {
    const next = control ? createChessClock(control, saved) : null
    setClock(next)
    return next
  }, [])

  useEffect(() => {
    if (!clock) return
    let pausedFor = null
    const onVisibilityChange = () => {
      if (document.hidden && clock.running()) {
        pausedFor = clock.running()
        clock.stop()
      } else if (!document.hidden && pausedFor) {
        clock.start(pausedFor)
        pausedFor = null
      }
    }
    const timer = setInterval(() => {
      const mark = clock.running()
      if (mark && clock.remaining(mark) === 0) {
        clock.stop()
        onTimeoutRef.current(mark)
      }
    }, CHECK_MS)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [clock])

  return { clock, reset }
}
