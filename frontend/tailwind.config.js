/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        black: '#000000',
        white: '#ffffff',
        blue: '#3b82f6',
        success: '#10B981',
        warning: '#F59E0B',
        error: '#EF4444',
        sunken: '#0f172a',
        'sunken-hover': '#1e293b',
        // Modern Space Cosmic Palette
        primary: '#6366F1',
        'primary-hover': '#4F46E5',
        secondary: '#10B981',
        'dark-bg': 'var(--dark-bg)',
        'dark-surface': 'var(--dark-surface)',
        'text-primary': 'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'border-color': 'var(--border-color)',
        // Fallbacks
        'neon-purple': '#6366F1',
        'cyber-cyan': '#06B6D4',
        'lime-green': '#10B981',
        'hot-pink': '#F43F5E',
        'dark-slate': '#090D16',
      },
      fontFamily: {
        headline: ['"Inter"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderWidth: {
        '1': '1px',
        '3': '3px',
        '5': '5px',
      },
      borderRadius: {
        none: '0px',
      },
      spacing: {
        'sp-1': '4px',
        'sp-2': '8px',
        'sp-3': '16px',
        'sp-4': '24px',
        'sp-5': '40px',
        'sp-6': '64px',
        'sp-7': '80px',
        'sp-8': '120px',
      },
      boxShadow: {
        none: 'none',
      }
    },
  },
  plugins: [],
}
