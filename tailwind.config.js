/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        heracles: {
          bg: '#101010',
          card: '#161616',
          elevated: '#1F1F1F',
          border: 'rgba(255, 255, 255, 0.08)',
          white: '#FFFFFF',
          muted: '#8E8E93',
          neon: '#CCFF00',
          neonHover: '#B8E600',
        }
      },
      fontFamily: {
        logo: ['KingRounded', 'Plus Jakarta Sans', 'sans-serif'],
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'neon': '0 0 20px rgba(204, 255, 0, 0.22)',
      }
    },
  },
  plugins: [],
};

