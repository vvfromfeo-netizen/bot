/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        surface2: 'var(--surface2)',
        line: 'var(--border)',
        text: 'var(--text)',
        muted: 'var(--muted)',
        accent: 'var(--accent)',
        accentfg: 'var(--accent-fg)',
        accentsoft: 'var(--accent-soft)',
        danger: 'var(--danger)',
        dangerfg: 'var(--danger-fg)',
        dangersoft: 'var(--danger-soft)',
        warning: 'var(--warning)',
        warningsoft: 'var(--warning-soft)',
        info: 'var(--info)',
        infosoft: 'var(--info-soft)',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16,24,40,.04), 0 8px 24px -12px rgba(16,24,40,.18)',
      },
    },
  },
  plugins: [],
};
