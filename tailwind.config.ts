import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        board: "0 24px 70px rgba(7, 28, 49, 0.16)",
      },
      keyframes: {
        place: {
          "0%": { opacity: "0", transform: "scale(0.45) rotate(-12deg)" },
          "70%": { transform: "scale(1.1) rotate(4deg)" },
          "100%": { opacity: "1", transform: "scale(1) rotate(0deg)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
      },
      animation: {
        place: "place 240ms cubic-bezier(.2,.9,.25,1) both",
        shimmer: "shimmer 2s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
