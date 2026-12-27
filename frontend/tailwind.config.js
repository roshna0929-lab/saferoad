/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        risk: {
          safe: '#10b981',       // Green
          low: '#84cc16',        // Light green
          moderate: '#eab308',   // Yellow
          high: '#f97316',       // Orange
          critical: '#ef4444',   // Red
        },
        brand: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
          950: '#042f2e',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'glow-safe': '0 0 20px -5px rgba(16, 185, 129, 0.4)',
        'glow-high': '0 0 20px -5px rgba(249, 115, 22, 0.4)',
        'glow-critical': '0 0 20px -5px rgba(239, 68, 68, 0.4)',
      }
    },
  },
  plugins: [],
}
