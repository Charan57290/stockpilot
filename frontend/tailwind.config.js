/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#172b4d',
        muted: '#64748b',
        canvas: '#f5f7fb',
        line: '#e6ebf2',
        brand: {
          50: '#eff8ff',
          100: '#dbeefe',
          500: '#2f80ed',
          600: '#1769d2',
          700: '#1454a8',
        },
      },
      boxShadow: {
        panel: '0 12px 35px rgba(21, 38, 63, 0.06)',
      },
    },
  },
  plugins: [],
};
