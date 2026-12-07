import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'paper-kraft': '#E8DCC8',
        'paper-kraft-deep': '#DAC7A8',
        'paper-cream': '#FAF4E8',
        'xmas-red': '#9E2A2B',
        'xmas-red-soft': '#F6E2E0',
        'pine-green': '#1F3D2B',
        'pine-soft': '#DCE6DF',
        'foil-gold': '#C89B3C',
        'foil-gold-soft': '#F3E7C6',
        'ink-brown': '#3D2B1F',
        'ink-muted': '#7A6352',
      },
      boxShadow: {
        scrapbook: '0 6px 18px rgba(61, 43, 31, 0.09)',
        'scrapbook-sm': '0 3px 10px rgba(61, 43, 31, 0.07)',
        wax: '0 6px 14px rgba(31, 61, 43, 0.32), inset 0 2px 3px rgba(255, 248, 231, 0.25)',
        'wax-red': '0 6px 14px rgba(158, 42, 43, 0.34), inset 0 2px 3px rgba(255, 248, 231, 0.25)',
      },
    },
  },
  plugins: [],
};

export default config;
