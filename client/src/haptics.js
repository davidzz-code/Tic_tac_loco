// Short vibrations as touch feedback. Only where the Vibration API exists
// (Android browsers); iOS Safari ignores it, so the setting is hidden there.
let enabled = true

export const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator

export function setHaptics(value) {
  enabled = value
}

export function vibrate(pattern) {
  if (enabled && canVibrate) navigator.vibrate(pattern)
}
