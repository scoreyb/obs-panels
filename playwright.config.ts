import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: 'tests/browser',
    testMatch: '**/*.spec.ts',
    fullyParallel: false,
    workers: 1,
    retries: 0,
    reporter: [['list']],
    timeout: 30_000,
    use: {
        ...devices['Desktop Chrome'],
        browserName: 'chromium',
        baseURL: 'http://127.0.0.1:8097',
        deviceScaleFactor: 1,
        viewport: { width: 1440, height: 900 },
        locale: 'en-US',
        timezoneId: 'UTC',
        colorScheme: 'dark',
        // reducedMotion is deliberately NOT set: some states need animations to run and finish.
    },
    projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
    webServer: {
        command: 'node tests/visual/serve.mjs',
        url: 'http://127.0.0.1:8097/config.html',
        reuseExistingServer: true,
        timeout: 15_000,
    },
});
