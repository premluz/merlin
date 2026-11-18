import { defineConfig } from "vitest/config";

// Explicit root so a stray vitest config in an ancestor directory is never picked up.
export default defineConfig({
  root: import.meta.dirname,
  test: { include: ["src/**/*.test.ts"] },
});
