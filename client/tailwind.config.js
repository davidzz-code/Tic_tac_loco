/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      // Design tokens: dark surfaces with a gold accent (yellow-500 for UI, yellow-600 for the board lines).
      colors: {
        app: '#242424',
        surface: '#2b2b2b',
        'surface-2': '#3a3a3a',
      },
      boxShadow: {
        modal: '0 20px 50px -12px rgba(0, 0, 0, 0.7)',
      },
    },
  },
  plugins: [],
}
