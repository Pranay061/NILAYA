/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#f0f4fa',
          100: '#dce5f2',
          200: '#b8cbe5',
          300: '#8da9d4',
          400: '#5e83bf',
          500: '#3d63a6',
          600: '#2d4c87',
          700: '#243c6d',
          800: '#1b2d52',
          900: '#0f172a',
          950: '#090e1a',
        },
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
        },
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 1px 2px -1px rgba(15, 23, 42, 0.05)',
        soft: '0 4px 20px -2px rgba(15, 23, 42, 0.06)',
        elevated: '0 12px 32px -4px rgba(15, 23, 42, 0.1)',
      },
    },
  },
  plugins: [],
};
