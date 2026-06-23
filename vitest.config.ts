import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      include: [
        "src/formula-dom.ts",
        "src/formula-block-mapper.ts",
        "src/formula-mapper.ts",
        "src/formula-index-mapper.ts",
        "src/formula-section-mapper.ts",
        "src/formula-parser.ts",
        "src/formula-resolver.ts",
        "src/selection-serializer.ts"
      ],
      provider: "v8",
      thresholds: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80
      }
    },
    environment: "jsdom",
    include: ["tests/**/*.test.ts"]
  }
});
