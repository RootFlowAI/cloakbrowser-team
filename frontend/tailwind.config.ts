import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: {
          0: "#f5f7fb",
          1: "#ffffff",
          2: "#ffffff",
          3: "#f1f5fb",
          4: "#e4eaf3",
        },
        border: {
          DEFAULT: "#e4eaf3",
          hover: "#bccce4",
        },
        accent: {
          DEFAULT: "#285bfa",
          hover: "#1647e0",
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
