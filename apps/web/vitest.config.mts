import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['test/**/*.test.ts'],
    // next-intl importe « next/server » sans extension : seul un module passé par Vite le trouve.
    server: { deps: { inline: ['next-intl'] } },
  },
});
