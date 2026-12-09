import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/**
 * Модульные тесты бизнес-логики клиента. Покрытие считается по критичным модулям:
 * API-клиент (токены, refresh, ошибки), форматирование и доступность мест, даты,
 * безопасный редирект и правила форм. Порог — 60 % (требование ЛР9), отчёт — coverage/.
 */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    reporters: ["default", ["junit", { outputFile: "reports/unit-junit.xml" }]],
    coverage: {
      provider: "v8",
      include: ["src/lib/api.ts", "src/lib/format.ts", "src/lib/datetime.ts", "src/lib/navigation.ts"],
      reporter: ["text", "html", "lcov", "json-summary"],
      reportsDirectory: "coverage",
      thresholds: { lines: 60, functions: 60, branches: 60, statements: 60 },
    },
  },
});
