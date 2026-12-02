import { defineConfig } from "vitest/config";
export default defineConfig({
  base: "/green-valley/",
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
