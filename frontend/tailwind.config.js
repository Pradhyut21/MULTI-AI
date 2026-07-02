/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#FAFAF8',
        ink: '#20140C',
        'ink-soft': '#5E4A3B',
        'ink-faint': '#9C8A78',
        espresso: '#5A3A24',
        'espresso-soft': '#F1E6D8',
        teal: '#1F5C4E',
        'teal-soft': '#E3EFEA',
        brass: '#B08D57',
        'brass-soft': '#F6EEDF',
        olive: '#3F6212',
        'olive-soft': '#EEF2E1',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Space Grotesk', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      }
    },
  },
  plugins: [],
}