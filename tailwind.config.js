/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Geist', 'Inter', 'sans-serif'],
      },
      colors: {
        // Branco vira um token de "primeiro plano" theme-aware: no escuro é branco,
        // no claro é quase-preto — assim todos os overlays white/[α] invertem sozinhos.
        white: 'rgb(var(--c-fg) / <alpha-value>)',
        ink: {
          0: 'var(--ink-0)',
          50: 'var(--ink-50)',
          100: 'var(--ink-100)',
          200: 'var(--ink-200)',
          300: 'var(--ink-300)',
          400: 'var(--ink-400)',
          500: 'var(--ink-500)',
          600: 'var(--ink-600)',
          700: 'var(--ink-700)',
          800: 'var(--ink-800)',
          900: 'var(--ink-900)',
          950: 'var(--ink-950)',
        },
      },
      backdropBlur: {
        xs: '4px',
        '2xs': '2px',
      },
      keyframes: {
        sheen: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        rise: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        glow: {
          '0%, 100%': { opacity: '0.4' },
          '50%': { opacity: '0.8' },
        },
      },
      animation: {
        sheen: 'sheen 1.6s ease-in-out',
        rise: 'rise 320ms cubic-bezier(0.22, 1, 0.36, 1)',
        glow: 'glow 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
