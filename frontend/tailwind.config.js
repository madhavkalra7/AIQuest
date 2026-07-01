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
        blue: '#0000ff',
        success: '#00C853',
        warning: '#FFCA28',
        error: '#EB0400',
        sunken: '#18181b',
        'sunken-hover': '#1f1f23',
        // Purple Stream Twitch Palette
        primary: '#9146FF',
        'primary-hover': '#A970FF',
        secondary: '#BF94FF',
        'dark-bg': '#0E0E10',
        'dark-surface': '#18181B',
        'text-primary': '#EFEFF1',
        'text-secondary': '#ADADB8',
        'border-color': '#2F2F35',
        // Legacy colors fallback
        'neon-purple': '#9146FF',
        'cyber-cyan': '#00f0ff',
        'lime-green': '#00C853',
        'hot-pink': '#ff007f',
        'dark-slate': '#0E0E10',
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
