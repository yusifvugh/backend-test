import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#0f766e", dark: "#134e4a", light: "#ccfbf1" },
      },
    },
  },
  plugins: [],
} satisfies Config;
