/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'space-bg':       '#0a0e1a',
        'space-deep':     '#000000',
        'space-cyan':     '#4af0ff',
        'space-green':    '#50c878',
        'space-amber':    '#f0c14a',
        'space-orange':   '#ff8c42',
        'space-magenta':  '#c850c0',
        'space-red':      '#c44a4a',
        'space-gray':     '#6a6a6a',
        'space-text':     '#e4e4f0',
        'space-text-dim': '#94a3b8',
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"IBM Plex Mono"', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
