/** @type {import('tailwindcss').Config} */

// ---------------------------------------------------------------------------
// Ourverse — design tokens (neobrutalist pastel)
//
// The visual language: flat pastel fills, thick ink outlines, hard offset
// shadows (no blur), chunky rounded shapes, playful black-pill badges.
// Everything funnels through here + styles/index.css:
//   colors      → flat pastels + semantic CSS-var tokens (theme-aware)
//   radius      → generous, soft scale (chunky cards, pill buttons)
//   shadows     → hard offset "sticker" elevation, zero blur
//   typography  → Space Grotesk (display) / Quicksand (body) / Caveat (hand)
//   motion      → shared keyframes; springs live in animations/variants.js
// Pages must reuse these tokens instead of hardcoding values.
// ---------------------------------------------------------------------------
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    // Radius scale (overrides default): chunky-soft across the app.
    borderRadius: {
      none: '0',
      sm: '0.375rem',
      DEFAULT: '0.5rem',
      md: '0.625rem',
      lg: '0.875rem',
      xl: '1.125rem',
      '2xl': '1.375rem',
      '3xl': '1.75rem',
      xl2: '1.75rem', // legacy alias
      xl3: '2.25rem',
      full: '9999px',
    },
    extend: {
      colors: {
        // Named flat pastels (fills, tiles, decorative shapes)
        'pastel-pink': '#f8c8d8',
        'pastel-pink-dark': '#f29ebd',
        'pastel-blue': '#c5ddf5',
        'pastel-blue-dark': '#93bfea',
        cream: '#fdf6ec',
        'warm-white': '#fffdf8',
        lavender: '#d8c7ef',
        'lavender-dark': '#b394e0',
        mint: '#cfe6df',
        butter: '#f7cf54',
        peach: '#f5b97e',
        ink: '#1a151f',
        // Semantic tokens backed by CSS variables (see styles/index.css)
        surface: {
          DEFAULT: 'rgb(var(--surface) / <alpha-value>)',
          2: 'rgb(var(--surface-2) / <alpha-value>)',
        },
        content: {
          DEFAULT: 'rgb(var(--content) / <alpha-value>)',
          muted: 'rgb(var(--content) / 0.65)',
          faint: 'rgb(var(--content) / 0.45)',
        },
        line: 'rgb(var(--line) / <alpha-value>)',
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          2: 'rgb(var(--accent-2) / <alpha-value>)',
        },
        danger: 'rgb(var(--danger) / <alpha-value>)',
        success: 'rgb(var(--success) / <alpha-value>)',
        star: 'rgb(var(--star) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Quicksand"', 'sans-serif'],
        hand: ['"Caveat"', 'cursive'],
      },
      // Hard offset "sticker" shadows — zero blur, ink-colored, theme-aware.
      boxShadow: {
        soft: '3px 3px 0 0 rgb(var(--shadow-ink))',
        lift: '5px 5px 0 0 rgb(var(--shadow-ink))',
        glow: '4px 4px 0 0 rgb(var(--shadow-ink))',
        'glow-accent': '3px 3px 0 0 rgb(var(--shadow-ink))',
        'glow-accent-lg': '5px 5px 0 0 rgb(var(--shadow-ink))',
        fab: '4px 4px 0 0 rgb(var(--shadow-ink))',
        press: '1px 1px 0 0 rgb(var(--shadow-ink))',
      },
      backgroundImage: {
        // Flat fills kept as "gradients" so existing bg-gradient-* classes
        // stay valid — neobrutalism wants solid color, not blends.
        'gradient-dreamy': 'linear-gradient(0deg, #cfe6df, #cfe6df)',
        'gradient-accent': 'linear-gradient(0deg, rgb(var(--accent)), rgb(var(--accent)))',
        'grid-paper':
          'linear-gradient(rgb(var(--line) / 0.08) 1.5px, transparent 1.5px), linear-gradient(90deg, rgb(var(--line) / 0.08) 1.5px, transparent 1.5px)',
      },
      transitionTimingFunction: {
        // Fast start, feather-soft landing — default for micro-interactions.
        'out-soft': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        twinkle: {
          '0%, 100%': { opacity: 0.2 },
          '50%': { opacity: 1 },
        },
        drift: {
          '0%, 100%': { transform: 'translate(0, 0) rotate(0deg)' },
          '33%': { transform: 'translate(30px, -22px) rotate(4deg)' },
          '66%': { transform: 'translate(-22px, 18px) rotate(-4deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgb(var(--accent) / 0.4)' },
          '50%': { boxShadow: '0 0 0 10px rgb(var(--accent) / 0)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        twinkle: 'twinkle 3s ease-in-out infinite',
        drift: 'drift 24s ease-in-out infinite',
        shake: 'shake 0.4s ease-in-out',
        shimmer: 'shimmer 1.8s linear infinite',
        'pulse-glow': 'pulse-glow 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
