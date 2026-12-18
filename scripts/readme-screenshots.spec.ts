// Takes the three README screenshots (docs/screenshots/) from the browser-test fixtures: npm run screenshots
import { test } from '@playwright/test';
import { BACKDROP, fixture, open, settle, stillTickers } from '../tests/browser/helpers';
const OUT = new URL('../docs/screenshots/', import.meta.url).pathname;

test('viewer', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await open(page, '/view.html', { state: stillTickers(fixture('view-news-stack')), backdrop: BACKDROP });
    await settle(page, 600);
    await page.screenshot({ path: OUT + 'viewer.png' });
});
test('dock', async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 760 });
    await open(page, '/config.html', { state: fixture('dock') });
    await settle(page, 1000);
    await page.screenshot({ path: OUT + 'dock.png' });
});
test('editor', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/editor.html?group=gnews', { state: fixture('editor-group') });
    await page.locator('.member-chip', { hasText: 'Name' }).click();
    await settle(page, 600);
    await page.screenshot({ path: OUT + 'editor.png' });
});
