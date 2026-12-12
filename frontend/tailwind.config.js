/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          violet: '#115E46', // Deep Forest Emerald primary CTA
          primary: '#115E46',
          primaryHover: '#0B4332',
          navy: '#13221D', // Deep Pine Charcoal ink
          amber: '#C87523', // Burnished Copper Amber accent
          surface: '#FBF9F5', // Warm Cream paper background
          border: '#E6E0D4', // Warm Stone hairline border
          emerald: '#15803D', // Success Green
          error: '#B91C1C', // Crimson Error
          muted: '#57534E', // Warm Stone muted text
          sage: '#E8F3EE', // Soft Sage tint
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
