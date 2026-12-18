import js from "@eslint/js";
import {defineConfig, globalIgnores} from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["lib/"]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["src/**/*.ts"],
    languageOptions: {parserOptions: {projectService: true}},
    rules: {
      // Catches a missing await, such as on the login check.
      "@typescript-eslint/no-floating-promises": "error",
    },
  },
);
