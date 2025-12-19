/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        mac: {
          sidebar: "#f8f8f8",  // Slightly lighter
          active: "#e0e0e0",   // Slightly darker for better contrast
          accent: "#2997ff",   // Modern Apple blue (slightly lighter/cleaner)
        }
      }
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}
