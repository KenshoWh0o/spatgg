import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT ?? 3100);
/** BASE_URL : adresse d'un site déjà en ligne à tester (ex. https://spatgg.vercel.app). */
const BASE_URL = process.env.BASE_URL;
/** Fausse base de joueurs inventés (`pnpm players:dev`) : les tests ne lisent ni n'écrivent la vraie. */
const PLAYERS = { SUPABASE_URL: 'http://localhost:3399', SUPABASE_PUBLISHABLE_KEY: 'cle-locale' };

/**
 * Tests de bout en bout sur le site construit (`pnpm build` d'abord), ou sur BASE_URL si elle est donnée : les tests des
 * joueurs sont alors sautés, car ils comptent sur les joueurs inventés.
 * PLAYWRIGHT_CHROMIUM_PATH : chemin d'un Chromium déjà installé, si on ne veut pas lancer `playwright install`.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: BASE_URL ?? `http://localhost:${PORT}`,
    trace: 'off',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
      : {},
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
  webServer: BASE_URL
    ? undefined
    : [
        { command: 'pnpm -w players:dev', url: PLAYERS.SUPABASE_URL, reuseExistingServer: !process.env.CI },
        { command: `pnpm start --port ${PORT}`, url: `http://localhost:${PORT}`, env: PLAYERS, reuseExistingServer: !process.env.CI },
      ],
});
