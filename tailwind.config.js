/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sim: {
          emerald: '#22c55e',
          teal: '#14b8a6',
          sky: '#0ea5e9',
          ink: '#0f172a',
        },
      },
      boxShadow: {
        hud: '0 8px 30px rgba(15, 23, 42, 0.14)',
      },
    },
  },
  plugins: [],
};
