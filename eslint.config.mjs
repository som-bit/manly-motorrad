import { defineConfig } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

// Layers, one direction (docs/architecture.md):
//   app/  ->  features/<domain>/  ->  components/ (shared)  ->  components/ui/
//   every layer may use lib/; lib/ uses nothing above it.
const layer = (message, ...groups) => ["error", { patterns: groups.map((group) => ({ group, message })) }];

export default defineConfig(
  ...nextVitals,
  {
    files: ["src/lib/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": layer("lib/ is data and logic: it must not import routes or UI.",
        ["@/app/*", "@/features/*", "@/components/*"]),
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/**"],
    rules: {
      "no-restricted-imports": layer("Shared components must not import routes or feature code.",
        ["@/app/*", "@/features/*"]),
    },
  },
  {
    files: ["src/components/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{
        regex: "^@/(app|features)/|^@/components/(?!ui/)",
        message: "UI primitives import only other primitives and lib/.",
      }] }],
    },
  },
  {
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": layer("Feature code must not import routes; move shared code into features/, components/ or lib/.",
        ["@/app/*"]),
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}", "src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-globals": ["error", { name: "fetch", message: "Components do not fetch: call a src/lib/api/ client." }],
    },
  },
);
