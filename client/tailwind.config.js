/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        charcoal: {
          950: '#090b10',
          900: '#0f121b',
          850: '#141824',
          800: '#191e2e',
          700: '#242b40',
        },
      },
      boxShadow: {
        glow: '0 0 40px -12px rgba(139, 92, 246, 0.35)',
      },
    },
  },
  plugins: [],
};
