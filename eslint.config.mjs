import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Async fetch callbacks in useEffect are intentional on client portals
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "mobile/**",
    "Her0-direct-source-clean/**",
    "hero-direct-source-clean/**",
    "hero-direct-src-tests-migrations/**",
  ]),
]);

export default eslintConfig;
