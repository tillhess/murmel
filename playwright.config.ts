import { defineConfig, devices } from '@playwright/test';

const ci = Boolean(process.env.CI);

// Browser-Tests laufen gegen den fertigen Build (npm run build), so wie er ausgeliefert wird.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  // In der Cloud rechnet WebKit ohne Grafikkarte: Die Startseite mit allen Themen braucht dort rund fünf Sekunden statt
  // einer Zehntelsekunde am Mac (gemessen 07.12.2026). Mehr Zeit nur dort, am Rechner bleiben die engen Grenzen.
  timeout: ci ? 90_000 : 30_000,
  expect: { timeout: ci ? 20_000 : 5_000 },
  reporter: ci ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    // Das Spiel folgt der Sprache des Geräts. Die Tests lesen deutsche Texte; andere Sprachen stellen sie selbst ein.
    locale: 'de-DE',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: !ci,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // WebKit im iPad-Format: kommt dem Zielgerät am nächsten
    { name: 'ipad', use: { ...devices['iPad Pro 11'] } },
  ],
});
