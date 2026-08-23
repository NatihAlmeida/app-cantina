/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'primary': {
          50: '#FFF4EE',
          100: '#FFE4D6',
          200: '#FFC6AC',
          300: '#FFA47D',
          400: '#FF8759',
          500: '#FF6B35',
          600: '#F0551E',
          700: '#D6420F',
          800: '#A8330C',
          900: '#7A2609',
        },
        'cantina-yellow': '#FFB627',
        'cantina-red': '#E63946',
        'cantina-blue': '#1A365D',
        'cantina-mint': '#F4F5F7',
        'cantina-beige': '#F4F5F7',
      },
      animation: {
        fadeIn: 'fadeIn 0.3s ease-in-out',
        scaleIn: 'scaleIn 0.2s ease-out',
        slideIn: 'slideIn 0.3s ease-out',
        slideInLeft: 'slideInLeft 0.25s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
}
