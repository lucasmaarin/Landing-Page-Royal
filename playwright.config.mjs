import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests/e2e',
    timeout: 30_000,
    workers: 1,
    reporter: [['list'], ['json', { outputFile: '.qa-artifacts/playwright.json' }]],
    use: {
        channel: 'chrome',
        headless: true,
        baseURL: 'http://127.0.0.1:4173',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure'
    },
    webServer: [
        { command: 'npm run dev', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI },
        { command: 'npm run dev:automacoes', url: 'http://127.0.0.1:4174', reuseExistingServer: !process.env.CI }
    ]
});
