/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'Noto Sans Tamil', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          ink: '#111111',
          gold: '#F5B800',
          goldDark: '#B98900',
          sand: '#F4F4F2',
        },
      },
    },
  },
  plugins: [],
}
