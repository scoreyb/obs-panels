import { expect, test } from '@playwright/test';
import { BACKDROP, fixture, open, settle, shot, STORAGE_KEY } from './helpers';

// the News stack preset group: a ticker with a name box stacked on it and a LIVE tag on that

test('view news stack at 1920x1080', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await open(page, '/view.html', { state: fixture('view-news-stack'), backdrop: BACKDROP });
    await settle(page, 600);
    await shot(page, 'view-news-stack');
});

test('view news stack at 2560x800', async ({ page }) => {
    await page.setViewportSize({ width: 2560, height: 800 });
    await open(page, '/view.html', { state: fixture('view-news-stack'), backdrop: BACKDROP });
    await settle(page, 600);
    await shot(page, 'view-news-stack-ultrawide');
});

test.describe('editor', () => {
    test.use({ viewport: { width: 1440, height: 950 } });

    test('editor with ghosts on (name box, ticker and tag shown dimmed)', async ({ page }) => {
        await open(page, '/editor.html?panel=pnews-name', { state: fixture('editor-group') });
        await page.getByRole('button', { name: 'Ticker', exact: true }).click();
        await page.getByRole('button', { name: 'Tag', exact: true }).click();
        await page.locator('#tab-layout').click();
        await settle(page, 600);
        await shot(page, 'editor-ghosts-on');
    });

    test('editor editing a saved group (member chips)', async ({ page }) => {
        await open(page, '/editor.html?group=gnews', { state: fixture('editor-group') });
        await page.locator('.member-chip', { hasText: 'Name' }).click();
        await page.locator('.ghost-toggle', { hasText: 'Ticker' }).click();
        await page.locator('.ghost-toggle', { hasText: 'Tag' }).click();
        await settle(page, 600);
        await shot(page, 'editor-group-edit');
    });

    test('editor group mode: a Slot field per member is saved into the group and its panels', async ({ page }) => {
        await open(page, '/editor.html?group=gnews&tab=layout', { state: fixture('editor-group') });
        await page.locator('.member-chip', { hasText: 'Name' }).click();
        await expect(page.getByText('Members with the same slot replace each other')).toBeVisible();
        await page.getByLabel('Slot', { exact: true }).fill('lower');
        await page.keyboard.press('Control+s');
        await settle(page, 400);
        const state = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);
        expect(state.groups[0].members.find((m: { memberId: string }) => m.memberId === 'name').slot).toBe('lower');
        expect(state.panels.find((p: { id: string }) => p.id === 'pnews-name').group.slot).toBe('lower');
    });
});
