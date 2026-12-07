import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // v2 明快雪夜灯火村 (Gemini Neon)
        'night-deep': '#0D2149',
        'night-sky': '#163E82',
        'night-mid': '#1E52A8',
        'night-light': '#2E72D2',
        'snow-hill': '#EFF7FF',
        'snow-mist': '#D6EBFF',
        'card-snow': '#FFFFFF',
        'card-cream': '#FFFDF5',
        'santa-red': '#E63946',
        'santa-red-deep': '#C02432',
        'santa-red-soft': '#FFE8EA',
        'holly-green': '#16A36E',
        'holly-deep': '#0F7A52',
        'holly-soft': '#E2F8EE',
        'star-gold': '#FFCA3A',
        'star-gold-deep': '#E09F1F',
        'star-gold-soft': '#FFF6D6',
        'berry-coral': '#FF5D6C',
        'ice-blue': '#8CCBFF',
        'ink-navy': '#1B2A4A',
        'ink-soft': '#5C6F91',

        // Legacy token aliases (kept until Batch 4 replaces all references)
        'paper-kraft': '#EFF7FF',
        'paper-kraft-deep': '#D6EBFF',
        'paper-cream': '#FFFFFF',
        'xmas-red': '#E63946',
        'xmas-red-soft': '#FFE8EA',
        'pine-green': '#16A36E',
        'pine-soft': '#E2F8EE',
        'foil-gold': '#FFCA3A',
        'foil-gold-soft': '#FFF6D6',
        'ink-brown': '#1B2A4A',
        'ink-muted': '#5C6F91',
      },
      boxShadow: {
        jelly: '0 10px 26px rgba(13, 33, 73, 0.16), 0 3px 0 rgba(190, 214, 245, 0.9)',
        'jelly-sm': '0 4px 12px rgba(13, 33, 73, 0.12)',
        envelope: '0 20px 44px rgba(8, 22, 54, 0.38)',
        'envelope-3d': '0 6px 0 #A51C2A, 0 24px 44px rgba(8, 22, 54, 0.42)',
        'tag-3d': '0 3px 0 rgba(140, 22, 34, 0.45)',
        'bulb-glow': '0 0 14px rgba(255, 202, 58, 0.85)',
        scrapbook: '0 10px 26px rgba(13, 33, 73, 0.16)',
        'scrapbook-sm': '0 4px 12px rgba(13, 33, 73, 0.12)',
        wax: '0 6px 16px rgba(22, 163, 110, 0.34)',
        'wax-red': '0 6px 16px rgba(230, 57, 70, 0.36)',
      },
    },
  },
  plugins: [],
};

export default config;
