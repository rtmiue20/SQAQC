/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'Be Vietnam Pro', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Outfit', 'Be Vietnam Pro', 'sans-serif'],
      },
      colors: {
        lotus: {
          stage: '#dfe0e5',
          card: '#ffffff',
          panel: '#f7f7f9',
          pill: '#f5f5f7',
          border: '#ecebf0',
          ink: '#14121a',
          soft: '#3a3745',
          mute: '#6f6d78',
          dark: '#0d0b14',
          violet: '#5e27f7',
          'violet-deep': '#3d12c6',
          'violet-mid': '#4c1ae1',
          periwinkle: '#6976f0',
          pink: '#ff6bab',
          'pink-deep': '#ff559d',
          'pink-soft1': '#fcd5e6',
          'pink-soft2': '#f8a7cb',
          yellow: '#ffce2b',
          'yellow-soft': '#f6e79c',
          orange: '#fa7921',
        },
      },
      borderRadius: {
        stage: '34px',
        panel: '28px',
        card: '22px',
      },
      boxShadow: {
        stage: '0 24px 70px rgba(17, 14, 32, 0.07)',
        violet: '0 12px 28px rgba(94, 39, 247, 0.25)',
        'violet-lg': '0 16px 34px rgba(94, 39, 247, 0.33)',
        indigo: '0 28px 65px rgba(45, 12, 152, 0.24)',
      },
    },
  },
  plugins: [],
};
