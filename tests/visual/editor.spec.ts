import { test, type Page } from '@playwright/test';
import { fixture, open, settle, shot } from './helpers';

test.use({ viewport: { width: 1440, height: 950 } });

const tab = async (page: Page, id: string) => {
    await page.locator(`#tab-${id}`).click();
    await settle(page, 400);
};
const NEW = '/editor.html';
const PANEL = '/editor.html?panel=pneon';

test('editor default', async ({ page }) => {
    await open(page, NEW, { state: fixture('dock') });
    await shot(page, 'editor-default');
});

for (const id of ['style', 'shape', 'text', 'layout', 'motion']) {
    test(`editor tab ${id}`, async ({ page }) => {
        await open(page, NEW, { state: fixture('dock') });
        await tab(page, id);
        await shot(page, `editor-tab-${id}`);
    });
}

test('editor tab fields (param + tool)', async ({ page }) => {
    await open(page, PANEL, { state: fixture('dock') });
    await tab(page, 'fields');
    await shot(page, 'editor-tab-fields');
});

test('editor panel selected, toolbar for Panel', async ({ page }) => {
    await open(page, NEW, { state: fixture('dock') });
    await page.locator('.estage .panel').first().click();
    await settle(page, 400);
    await shot(page, 'editor-toolbar-panel');
});

test('editor panel selected, toolbar for Title', async ({ page }) => {
    await open(page, NEW, { state: fixture('dock') });
    await page.locator('.estage .panel .title').first().click();
    await settle(page, 400);
    await shot(page, 'editor-toolbar-title');
});

test('editor stress test on', async ({ page }) => {
    await open(page, NEW, { state: fixture('dock') });
    await page.locator('label[for="stress-toggle"]').click();
    await settle(page, 600);
    await shot(page, 'editor-stress');
});

test('editor slice guides', async ({ page }) => {
    await open(page, '/editor.html?panel=pslice', { state: fixture('editor-slice') });
    await tab(page, 'style');
    await settle(page, 600);
    await shot(page, 'editor-slice-guides');
});

test('editor import dialog', async ({ page }) => {
    await open(page, NEW, { state: fixture('dock') });
    await page.getByRole('button', { name: 'Import .obspanel…' }).click();
    await settle(page, 400);
    await shot(page, 'editor-import-dialog');
});

test('editor editing a panel (neon, live)', async ({ page }) => {
    await open(page, PANEL, { state: fixture('dock') });
    await tab(page, 'motion');
    await shot(page, 'editor-panel-neon');
});

test('editor ticker panel, layout tab', async ({ page }) => {
    await open(page, '/editor.html?panel=pticker', { state: fixture('dock') });
    await tab(page, 'layout');
    await shot(page, 'editor-ticker-layout');
});
