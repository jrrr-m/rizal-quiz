// Tailwind CSS configuration mapping the archival rag-paper/espresso-charcoal theme tokens and animation keyframes.
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-raised': 'var(--surface-raised)',
        ink: 'var(--text)',
        'ink-secondary': 'var(--text-secondary)',
        'ink-muted': 'var(--text-muted)',
        line: 'var(--border)',
        'line-strong': 'var(--border-strong)',
        accent: 'var(--accent)',
        'accent-hover': 'var(--accent-hover)',
        'accent-soft': 'var(--accent-soft)',
        'accent-border': 'var(--accent-border)',
        'btn-primary-bg': 'var(--btn-primary-bg)',
        'btn-primary-hover': 'var(--btn-primary-hover)',
        'btn-primary-text': 'var(--btn-primary-text)',
        good: 'var(--good)',
        'good-bg': 'var(--good-bg)',
        'good-border': 'var(--good-border)',
        warn: 'var(--warn)',
        'warn-bg': 'var(--warn-bg)',
        'warn-border': 'var(--warn-border)',
        bad: 'var(--bad)',
        'bad-bg': 'var(--bad-bg)',
        'bad-border': 'var(--bad-border)',
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['var(--font-sans)', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        xs: '4px',
        sm: '8px',
        md: '12px',
        lg: '16px',
      },
      boxShadow: {
        card: 'var(--shadow-sm)',
        float: 'var(--shadow-float)',
      },
      transitionTimingFunction: {
        ink: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        pulseGood: {
          '0%': { boxShadow: '0 0 0 0 rgba(31, 107, 69, 0.25)' },
          '70%': { boxShadow: '0 0 0 8px rgba(31, 107, 69, 0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(31, 107, 69, 0)' },
        },
        checkDraw: {
          '0%': { strokeDashoffset: '28' },
          '100%': { strokeDashoffset: '0' },
        },
        paperFall: {
          '0%': { opacity: '0', transform: 'translateY(-12px) rotate(0deg)' },
          '20%': { opacity: '0.85' },
          '100%': { opacity: '0', transform: 'translateY(42px) rotate(140deg)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.4s infinite linear',
        'pulse-good': 'pulseGood 600ms cubic-bezier(0.22, 1, 0.36, 1)',
        'check-draw': 'checkDraw 280ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'paper-fall': 'paperFall 720ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
      },
    },
  },
  plugins: [],
};

export default config;
