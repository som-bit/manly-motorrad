import type { Config } from "tailwindcss";

// Utilities are limited to the design tokens and read them from src/styles/tokens.css, so values are
// defined in one place. Rules: CLAUDE.md "Design rules".
const space = {
  0: "0px", px: "1px",
  1: "var(--space-1)", 2: "var(--space-2)", 3: "var(--space-3)", 4: "var(--space-4)", 6: "var(--space-6)",
  8: "var(--space-8)", 12: "var(--space-12)", 16: "var(--space-16)", 24: "var(--space-24)", 32: "var(--space-32)",
};

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {},
    padding: space,
    margin: { ...space, auto: "auto" },
    gap: space,
    space,
    fontFamily: { sans: "var(--font-sans)", mono: "var(--font-mono)" },
    fontSize: {
      label: ["var(--text-label)", { lineHeight: "var(--leading-body)", letterSpacing: "var(--tracking-label)" }],
      small: ["var(--text-small)", { lineHeight: "var(--leading-body)" }],
      body: ["var(--text-body)", { lineHeight: "var(--leading-body)" }],
      h3: ["var(--text-h3)", { lineHeight: "var(--leading-heading)" }],
      h2: ["var(--text-h2)", { lineHeight: "var(--leading-heading)" }],
      "display-sm": ["var(--text-display-sm)", { lineHeight: "var(--leading-display)" }],
      "display-md": ["var(--text-display-md)", { lineHeight: "var(--leading-display)" }],
      "display-lg": ["var(--text-display-lg)", { lineHeight: "var(--leading-display)" }],
    },
    borderRadius: { none: "0", DEFAULT: "var(--radius)" },
    transitionDuration: { DEFAULT: "var(--dur-ui)", micro: "var(--dur-micro)", ui: "var(--dur-ui)", reveal: "var(--dur-reveal)" },
    transitionTimingFunction: { DEFAULT: "var(--ease)" },
  },
  plugins: [],
};
export default config;
