/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,html}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Lora', 'Georgia', 'serif'],
      },
      colors: {
        lume: {
          bg: '#070b14',
          surface: '#0f172a',
          card: '#131c31',
          cyan: '#22d3ee',
          indigo: '#6366f1',
        },
      },
    },
  },
  plugins: [],
};
