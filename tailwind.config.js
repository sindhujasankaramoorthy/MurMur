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
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        wordmark: ['"Grand Hotel"', 'cursive', 'serif'],
      },
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary, #0095F6)',
          hover: 'var(--color-primary-hover, #1877F2)',
          light: 'var(--color-secondary, #E1306C)',
        },
        secondary: {
          DEFAULT: 'var(--color-secondary, #E1306C)',
          soft: 'var(--color-secondary-soft, #FCE7F3)',
        },
        // Light Palette
        'light-bg': 'var(--color-bg-light, #FAFAFA)',
        'light-surface': 'var(--color-surface-light, #FFFFFF)',
        'light-received': 'var(--color-received-light, #EFEFEF)',
        'light-main': 'var(--color-main-light, #111111)',
        'light-muted': 'var(--color-muted-light, #737373)',
        'light-border': 'var(--color-border-light, #DBDBDB)',
        // Instagram True Dark Palette
        'dark-bg': 'var(--color-bg-dark, #000000)',
        'dark-sidebar': 'var(--color-sidebar-dark, #000000)',
        'dark-surface': 'var(--color-surface-dark, #121212)',
        'dark-received': 'var(--color-received-dark, #262626)',
        'dark-sent': 'var(--color-primary, #3797F0)',
        'dark-main': 'var(--color-main-dark, #F5F5F5)',
        'dark-muted': 'var(--color-muted-dark, #A8A8A8)',
        'dark-border': 'var(--color-border-dark, #262626)',
        'insta-red': '#FF3040',
        'insta-blue': '#0095F6',
        'insta-pink': '#E1306C',
        'insta-purple': '#833AB4',
      },
      boxShadow: {
        'soft-sm': '0 1px 2px rgba(0, 0, 0, 0.06)',
        'soft': '0 2px 10px rgba(0, 0, 0, 0.14)',
        'soft-md': '0 6px 20px rgba(0, 0, 0, 0.25)',
        'soft-lg': '0 12px 36px rgba(0, 0, 0, 0.4)',
        'primary-glow': '0 0 24px rgba(0, 149, 246, 0.28)',
      },
      borderRadius: {
        'bubble': '1.375rem',
      }
    },
  },
  plugins: [],
};
