/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './client/index.html',
    './client/src/**/*.{js,jsx,ts,tsx}',
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary, #50638F)',
          hover: 'var(--color-primary-hover, #42537A)',
          light: 'var(--color-secondary, #DCD5F7)',
        },
        secondary: {
          DEFAULT: 'var(--color-secondary, #DCD5F7)',
          soft: 'var(--color-secondary-soft, #EBE7FA)',
        },
        // Light Palette (Default: Cloud #F1F0F6 and White #FFFFFF)
        'light-bg': 'var(--color-bg-light, #F1F0F6)',
        'light-surface': 'var(--color-surface-light, #FFFFFF)',
        'light-received': 'var(--color-received-light, #EEEEF3)',
        'light-main': 'var(--color-main-light, #292B35)',
        'light-muted': 'var(--color-muted-light, #858795)',
        'light-border': 'var(--color-border-light, #E5E3ED)',
        // Dark Palette
        'dark-bg': 'var(--color-bg-dark, #1C2033)',
        'dark-sidebar': 'var(--color-sidebar-dark, #232840)',
        'dark-surface': 'var(--color-surface-dark, #2A3047)',
        'dark-received': 'var(--color-received-dark, #343D56)',
        'dark-sent': 'var(--color-primary, #50638F)',
        'dark-main': 'var(--color-main-dark, #EEF0F8)',
        'dark-muted': 'var(--color-muted-dark, #9EA5BF)',
        'dark-border': 'var(--color-border-dark, #3A4260)',
      },
      boxShadow: {
        'soft-sm': '0 1px 3px rgba(0, 0, 0, 0.05)',
        'soft': '0 2px 10px rgba(80, 99, 143, 0.08)',
        'soft-md': '0 4px 18px rgba(80, 99, 143, 0.08)',
        'soft-lg': '0 10px 30px rgba(80, 99, 143, 0.12)',
        'primary-glow': '0 0 25px rgba(80, 99, 143, 0.25)',
      },
      borderRadius: {
        'bubble': '1.15rem',
      }
    },
  },
  plugins: [],
};
