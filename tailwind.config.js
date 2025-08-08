import typography from '@tailwindcss/typography'

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx,html}',
    './public/**/*.html',
  ],
  theme: {
    extend: {},
  },
  plugins: [typography],
}


