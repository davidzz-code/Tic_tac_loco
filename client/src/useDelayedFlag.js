import { useEffect, useRef, useState } from 'react'

// Follows `flag`, but turns on only after it has been true for `delayMs` and,
// once on, stays on for at least `minVisibleMs`. Avoids flashing short states.
export function useDelayedFlag(flag, delayMs = 300, minVisibleMs = 600) {
  const [visible, setVisible] = useState(false)
  const shownAt = useRef(0)

  useEffect(() => {
    if (flag && !visible) {
      const timer = setTimeout(() => {
        shownAt.current = performance.now()
        setVisible(true)
      }, delayMs)
      return () => clearTimeout(timer)
    }
    if (!flag && visible) {
      const timer = setTimeout(() => setVisible(false), Math.max(0, minVisibleMs - (performance.now() - shownAt.current)))
      return () => clearTimeout(timer)
    }
  }, [flag, visible, delayMs, minVisibleMs])

  return visible
}
