// Tailwind CSS configuration mapping the archival rag-paper and espresso-charcoal theme tokens.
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
    },
  },
  plugins: [],
};

export default config;
