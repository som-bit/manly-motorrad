import type { Config } from "tailwindcss";

// Spacing, type and motion utilities are limited to the design tokens (src/styles/tokens.css).
const space = { 0: "0px", px: "1px", 1: "4px", 2: "8px", 3: "12px", 4: "16px", 6: "24px", 8: "32px", 12: "48px", 16: "64px", 24: "96px" };

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {},
    padding: space,
    margin: { ...space, auto: "auto" },
    gap: space,
    space,
    fontSize: {
      xs: ["12px", { lineHeight: "1.5" }],
      sm: ["14px", { lineHeight: "1.6" }],
      base: ["16px", { lineHeight: "1.6" }],
      lg: ["20px", { lineHeight: "1.35" }],
      xl: ["28px", { lineHeight: "1.25" }],
      display: ["var(--text-display)", { lineHeight: "1.1" }],
    },
    transitionDuration: { DEFAULT: "250ms", micro: "150ms", ui: "250ms", reveal: "500ms" },
    transitionTimingFunction: { DEFAULT: "cubic-bezier(.2, .7, .2, 1)" },
  },
  plugins: [],
};
export default config;
