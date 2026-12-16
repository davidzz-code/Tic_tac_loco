import { useEffect, useState } from 'react'
import { TimerIcon } from 'lucide-react'
import { formatDuration } from '../stopwatch'

// Live game duration. Re-renders only itself, once per second.
export default function GameClock({ clock, className = '' }) {
  const [seconds, setSeconds] = useState(() => Math.floor(clock.elapsed() / 1000))

  useEffect(() => {
    const id = setInterval(() => setSeconds(Math.floor(clock.elapsed() / 1000)), 250)
    return () => clearInterval(id)
  }, [clock])

  return (
    <div className={`flex items-center gap-1.5 text-sm tabular-nums text-gray-400 ${className}`}>
      <TimerIcon className="h-4 w-4" />
      {formatDuration(seconds * 1000)}
    </div>
  )
}
