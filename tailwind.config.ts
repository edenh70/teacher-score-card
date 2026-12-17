import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: "#0B1026",
        surface: "#131B3A",
        "surface-light": "#1B2652",
        "cyan-neon": "#00E5FF",
        gold: "#FFB800",
      },
      fontFamily: {
        heebo: ["var(--font-heebo)", "sans-serif"],
      },
      boxShadow: {
        "neon-cyan": "0 0 16px rgba(0, 229, 255, 0.45)",
        "neon-gold": "0 0 18px rgba(255, 184, 0, 0.45)",
      },
    },
  },
  plugins: [],
};

export default config;
