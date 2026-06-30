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
        success: '#008000',
        warning: '#ffa500',
        error: '#ff0000',
        sunken: '#f0f0f0',
        'sunken-hover': '#e8e8e8',
        // Cyberpunk Arcade Palette
        'neon-purple': '#9d4edd',
        'cyber-cyan': '#00f0ff',
        'lime-green': '#39ff14',
        'hot-pink': '#ff007f',
        'dark-slate': '#0b0f19',
      },
      fontFamily: {
        headline: ['"Archivo Black"', 'sans-serif'],
        body: ['"Work Sans"', 'sans-serif'],
        mono: ['"Space Mono"', 'monospace'],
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
