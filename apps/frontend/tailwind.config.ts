import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f2f6f5',
          100: '#dfe9e6',
          200: '#bed3cd',
          300: '#96b6ac',
          400: '#6d9789',
          500: '#4f7c6d',
          600: '#3c6355',
          700: '#324f45',
          800: '#2b4139',
          900: '#25362f',
        },
        // Near-black overlay tone for hero/detail-page scrims and dark sections — sits
        // slightly warmer than pure black so it reads as an intentional shade of brand-900,
        // not an unrelated gray.
        ink: {
          DEFAULT: '#12100e',
          50: '#f5f4f3',
          100: '#e4e1de',
          200: '#c2bcb6',
          300: '#8f857c',
          400: '#5c5349',
          500: '#332d26',
          600: '#241f1a',
          700: '#1c1815',
          800: '#171310',
          900: '#12100e',
        },
        // Warm accent for CTA pills — the one deliberate contrast color against the muted
        // green brand palette and near-black overlays, reserved for primary actions only.
        coral: {
          50: '#fef2ee',
          100: '#fde1d7',
          400: '#f4805a',
          500: '#ec6b40',
          600: '#d8542a',
          700: '#b44322',
        },
      },
      fontSize: {
        // Oversized display sizes for the hero headline and the faint model wordmark on the
        // car detail page — clamp() keeps them proportional across viewport widths instead of
        // needing a separate mobile override for every usage.
        'display-1': ['clamp(2.75rem, 7vw, 6rem)', { lineHeight: '1.02', letterSpacing: '-0.02em' }],
        'display-2': ['clamp(2rem, 4.5vw, 3.5rem)', { lineHeight: '1.05', letterSpacing: '-0.01em' }],
        wordmark: ['clamp(4.5rem, 20vw, 16rem)', { lineHeight: '0.9', letterSpacing: '-0.03em' }],
      },
      keyframes: {
        breathe: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.12)' },
        },
        'flip-in': {
          '0%': { opacity: '0', transform: 'perspective(1400px) rotateY(-42deg) translateY(28px)' },
          '100%': { opacity: '1', transform: 'perspective(1400px) rotateY(0deg) translateY(0)' },
        },
        'scroll-cue': {
          '0%, 100%': { transform: 'translateY(0)', opacity: '0.5' },
          '50%': { transform: 'translateY(10px)', opacity: '1' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        breathe: 'breathe 4.5s ease-in-out infinite',
        'flip-in': 'flip-in 0.9s cubic-bezier(0.16, 1, 0.3, 1) both',
        'scroll-cue': 'scroll-cue 1.8s ease-in-out infinite',
        'fade-up': 'fade-up 0.7s cubic-bezier(0.16, 1, 0.3, 1) both',
      },
    },
  },
  plugins: [],
};

export default config;
