import type { Config } from 'tailwindcss';
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: { extend: { colors: { ink: { 950: '#060b14', 900: '#0b1320', 800: '#111c2e', 700: '#1b2a42' } } } },
  plugins: [],
} satisfies Config;
