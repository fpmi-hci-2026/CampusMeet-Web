/**
 * Конфиг для `npx playwright merge-reports` в CI: блобы матрицы записаны в разных корнях
 * (раннер — /home/runner/work/…, визуальные тесты — /work в Docker-образе Playwright).
 * Общий testDir делает пути тестов одинаковыми и позволяет объединить отчёты.
 */
export default { testDir: "./e2e" };
