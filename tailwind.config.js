import { nextui } from "@nextui-org/theme";

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./node_modules/@nextui-org/theme/dist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      backgroundImage: {
        sea: "url('/kakele/background.png')",
        inside: "url('/kakele/inside.png')",
      },
      colors: {
        teak: {
          50: "#f8f5ee",
          100: "#ede7d4",
          200: "#dcceac",
          300: "#c7af7d",
          400: "#be9f6a",
          500: "#a7824b",
          600: "#90673e",
          700: "#744f34",
          800: "#624331",
          900: "#55392e",
          950: "#301e18",
        },
        "dark-bg": "#66645d",
        "text-colors-main-body": "#e9e1d1",
        turquoise: "#6bdecc",
        tomato: "#f15050",
        "white-blue-glow": "#baeffb",
        "main-tan-ui": "#e2ded3",
        black: "#000",
        "black-scrim": "rgba(0, 0, 0, 0.6)",
        gray: {
          100: "#282828",
          200: "rgba(0, 0, 0, 0.2)",
          300: "rgba(0, 0, 0, 0.7)",
          400: "rgba(0, 0, 0, 0.5)",
        },
        gainsboro: "rgba(226, 222, 211, 0.4)",
        white: "#fff",
        darkslategray: "#4a4944",
      },
      borderRadius: {
        "13xl": "32px",
        "16xl": "35px",
      },
    },
  },
  darkMode: "class",
  plugins: [nextui()],
};
