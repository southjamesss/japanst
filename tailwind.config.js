/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      boxShadow: {
        glow: '0 28px 90px rgba(120, 63, 4, 0.22)',
        card: '0 18px 48px rgba(15, 23, 42, 0.12)',
      },
      fontFamily: {
        sans: ['IBM Plex Sans Thai', 'Noto Sans Thai', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
      animation: {
        float: 'float 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
