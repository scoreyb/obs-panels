import { test } from '@playwright/test';
import { fixture, open, settle, shot } from './helpers';

test.use({ viewport: { width: 420, height: 1000 } });

test('dock default list', async ({ page }) => {
    await open(page, '/config.html', { state: fixture('dock') });
    await settle(page, 1000); // the countdown readout ticks every 500 ms
    await shot(page, 'dock-default', { fullPage: true });
});

test('dock card expanded (settings + counters)', async ({ page }) => {
    await open(page, '/config.html', { state: fixture('dock') });
    await page.locator('.card[data-id="pneon"] .card-main').click();
    await settle(page, 1000);
    await shot(page, 'dock-card-expanded', { fullPage: true });
});

test('dock card expanded (look picker, classic)', async ({ page }) => {
    await open(page, '/config.html', { state: fixture('dock') });
    await page.locator('.card[data-id="pclassic"] .card-main').click();
    await settle(page, 1000);
    await shot(page, 'dock-card-expanded-classic', { fullPage: true });
});

test('dock live filter', async ({ page }) => {
    await open(page, '/config.html', { state: fixture('dock') });
    await page.getByRole('button', { name: 'Live', exact: true }).click();
    await settle(page, 600);
    await shot(page, 'dock-live-filter', { fullPage: true });
});

test('dock add / preset sheet', async ({ page }) => {
    await open(page, '/config.html', { state: fixture('dock') });
    await page.getByRole('button', { name: '+ From preset' }).click();
    await settle(page, 800);
    await shot(page, 'dock-preset-sheet');
});

test('dock import / export sheet', async ({ page }) => {
    await open(page, '/config.html', { state: fixture('dock') });
    await page.getByRole('button', { name: 'Import / export' }).click();
    await settle(page, 600);
    await shot(page, 'dock-import-sheet');
});

test('dock empty', async ({ page }) => {
    await open(page, '/config.html');
    await settle(page, 600);
    await shot(page, 'dock-empty');
});

// No view is open in these tests, so after the 5 s grace period (fake clock) the dock shows "View not responding".
test('dock link failed', async ({ page }) => {
    await open(page, '/config.html', { state: fixture('dock') });
    await settle(page, 8000);
    await shot(page, 'dock-link-failed', { fullPage: true });
});

for (const id of ['pticker', 'pbadge']) {
    test(`dock card expanded (${id})`, async ({ page }) => {
        await open(page, '/config.html', { state: fixture('dock') });
        await page.locator(`.card[data-id="${id}"] .card-main`).click();
        await settle(page, 800);
        await shot(page, `dock-card-expanded-${id.slice(1)}`, { fullPage: true });
    });
}
