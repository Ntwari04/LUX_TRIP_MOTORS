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
      },
    },
  },
  plugins: [],
};

export default config;
