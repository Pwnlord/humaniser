import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gold: 'var(--gold)',
        'gold-light': 'var(--gold-light)',
        'sleek-black': 'var(--black)',
        'sleek-card': 'var(--card)',
        'sleek-border': 'var(--border)',
        'sleek-muted': 'var(--muted)',
        'sleek-text': 'var(--text)',
        'sleek-white': 'var(--white)',
      },
      fontFamily: {
        cormorant: ['var(--font-cormorant)', 'serif'],
        'dm-sans': ['var(--font-dm-sans)', 'sans-serif'],
      },
    },
  },
}

export default config
