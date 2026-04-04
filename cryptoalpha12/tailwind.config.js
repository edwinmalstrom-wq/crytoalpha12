/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: "#000000",
        panel: "#0a0a0a",
        border: "#1f1f1f",
        muted: "#737373",
        teal: {
          DEFAULT: "#00ffa3",
          dim: "rgba(0, 255, 163, 0.15)",
        },
        /** Positive P/L — neon green in the reference UI */
        gain: {
          DEFAULT: "#39ff14",
          dim: "rgba(57, 255, 20, 0.12)",
        },
        danger: "#ff4d4d",
        fear: "#8b1a1a",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
