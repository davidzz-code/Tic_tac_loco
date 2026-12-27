import { useCallback, useEffect, useState } from 'react'
import { setMuted, primeAudio } from '../sound'
import { setHaptics, vibrate } from '../haptics'

function readFlag(key, fallback) {
  try {
    const value = window.localStorage.getItem(key)
    return value === null ? fallback : value === 'true'
  } catch {
    return fallback
  }
}

// A boolean preference kept in localStorage (writes can fail in private modes: the value still applies).
function usePersistentFlag(key, fallback) {
  const [value, setValue] = useState(() => readFlag(key, fallback))
  const update = useCallback((next) => {
    setValue(next)
    try {
      window.localStorage.setItem(key, String(next))
    } catch (error) {
      console.error(`Error saving ${key} to storage:`, error)
    }
  }, [key])
  return [value, update]
}

// Player preferences (Settings menu), kept in sync with the sound and haptics modules.
export function useSettings() {
  const [soundMuted, setSoundMuted] = usePersistentFlag('sound-muted', false)
  const [hapticsOn, setHapticsFlag] = usePersistentFlag('haptics', true)
  const [confirmTap, setConfirmTap] = usePersistentFlag('confirm-tap', true)
  const [showPencil, setShowPencil] = usePersistentFlag('show-pencil', false)

  useEffect(() => setMuted(soundMuted), [soundMuted])
  useEffect(() => setHaptics(hapticsOn), [hapticsOn])

  // Unlock audio on the first user interaction (browser autoplay policy).
  useEffect(() => {
    const unlock = () => {
      primeAudio()
      window.removeEventListener('pointerdown', unlock)
    }
    window.addEventListener('pointerdown', unlock)
    return () => window.removeEventListener('pointerdown', unlock)
  }, [])

  const setSoundOn = useCallback((on) => setSoundMuted(!on), [setSoundMuted])
  const setHapticsOn = useCallback((on) => {
    setHapticsFlag(on)
    setHaptics(on) // right away, so the confirmation buzz below isn't swallowed
    if (on) vibrate(15)
  }, [setHapticsFlag])

  return { soundOn: !soundMuted, setSoundOn, hapticsOn, setHapticsOn, confirmTap, setConfirmTap, showPencil, setShowPencil }
}
