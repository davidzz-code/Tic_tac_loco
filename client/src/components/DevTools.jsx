import { useState } from 'react'
import { TURNS } from '../constants'

// Ends the game at once (✕ wins, ○ wins or draw) to check the result screen without playing.
export default function DevTools({ onEnd }) {
  const [open, setOpen] = useState(false)
  const options = [
    { label: 'Gana ✕', result: TURNS.X },
    { label: 'Gana ○', result: TURNS.O },
    { label: 'Empate', result: false },
  ]
  return (
    <div className="fixed left-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-center gap-1.5 text-xs font-semibold">
      <button type="button" className="h-8 px-2.5 rounded-lg bg-fuchsia-600 text-white" onClick={() => setOpen((o) => !o)}>DEV</button>
      {open && options.map(({ label, result }) => (
        <button key={label} type="button" className="h-8 px-2.5 rounded-lg bg-white text-[#141414]" onClick={() => { setOpen(false); onEnd(result) }}>{label}</button>
      ))}
    </div>
  )
}
