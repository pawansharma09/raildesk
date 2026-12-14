/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          '"Noto Sans Devanagari"',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        serif: ['"Noto Serif"', 'Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
      },
      colors: {
        navy: {
          50: '#F0F4F9',
          100: '#DCE5F1',
          200: '#BCCCE2',
          300: '#8EABD0',
          400: '#5881B6',
          500: '#355F98',
          600: '#25497B',
          700: '#1B3A63',
          800: '#142F52',
          900: '#0F2A4A',
          950: '#091A2E',
        },
      },
    },
  },
  plugins: [],
};
