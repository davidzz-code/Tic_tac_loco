import confetti from 'canvas-confetti'
import { PALETTE } from './palette'

// Win confetti in the brand colours only.
export function brandConfetti() {
  confetti({ colors: [PALETTE.x, PALETTE.o, PALETTE.gold, '#ffffff'] })
}
