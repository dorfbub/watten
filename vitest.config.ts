import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/*/test/**/*.test.ts', 'apps/*/src/**/*.test.ts'],
    // Abgeklemmt seit W7: der Tutor bis W16 (siehe tsconfig.json).
    exclude: ['**/node_modules/**', 'packages/tutor/**', 'apps/web/src/tutor/**'],
    // Der Kontrasttest liest tokens.css als Text (?raw); dafür muss Vitest CSS verarbeiten.
    css: { include: [/tokens\.css/] },
  },
});
