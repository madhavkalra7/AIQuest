/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class', // Enables dark mode toggling using a 'class' on html node
  content: [
    "./src/**/*.{html,js,ts,jsx,tsx,vue}",
    "./components/**/*.{html,js,ts,jsx,tsx}",
    "./pages/**/*.{html,js,ts,jsx,tsx}",
    "./index.html",
  ],
  theme: {
    extend: {
      colors: {
        // Premium Dark Backgrounds
        gray: {
          950: '#070a13',
          900: '#0f1424',
          800: '#1b233d',
          700: '#2b3658',
        },
        // Main Core Theme Colors (Indigo, Violet, Emerald, Slate etc.)
        brand: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6', // Main Primary Accent
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
          950: '#2e1065',
        },
        // Complementary Accent Glow
        accent: {
          cyan: '#06b6d4',
          rose: '#f43f5e',
          glow: '#d946ef', // Neon Magenta/Pink glow
        }
      },
      fontFamily: {
        // Modern, premium Sans & Headings
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        display: ['Outfit', 'sans-serif'], // Best suited for large Hero headings and sections
      },
      boxShadow: {
        // Glowing highlights for glass cards
        'glow-primary': '0 0 20px 0px rgba(139, 92, 246, 0.15)',
        'glow-accent': '0 0 25px 0px rgba(217, 70, 239, 0.2)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      },
      borderWidth: {
        '0.5': '0.5px',
      },
      animation: {
        // Smooth entry and gradient cycle movements
        'gradient-x': 'gradient-x 10s ease infinite',
        'fade-in-up': 'fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'border-flow': 'border-flow 6s linear infinite',
      },
      keyframes: {
        'gradient-x': {
          '0%, 100%': { 'background-position': '0% 50%' },
          '50%': { 'background-position': '100% 50%' },
        },
        'fadeInUp': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'border-flow': {
          '0%, 100%': { 'border-color': 'rgba(139, 92, 246, 0.2)' },
          '50%': { 'border-color': 'rgba(217, 70, 239, 0.6)' },
        }
      }
    },
  },
  plugins: [],
}
