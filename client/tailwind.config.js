import { PALETTE } from './src/palette.js'

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      // Design tokens: near-black surfaces, ✕ / ○ player colours and a gold accent (see palette.js).
      colors: {
        app: '#141414',
        surface: '#1c1c1c',
        'surface-2': '#262626',
        x: PALETTE.x,
        o: PALETTE.o,
        gold: { DEFAULT: PALETTE.gold, light: PALETTE.goldLight },
      },
      boxShadow: {
        modal: '0 20px 50px -12px rgba(0, 0, 0, 0.7)',
      },
    },
  },
  plugins: [],
}
