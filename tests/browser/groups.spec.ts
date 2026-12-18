import { expect, test } from '@playwright/test';
import { fixture, open, settle, STORAGE_KEY } from './helpers';

// the News stack preset group in the editor: slots are saved into the group and its panels

test.describe('editor', () => {
    test.use({ viewport: { width: 1440, height: 950 } });

    test('editor group mode: a Slot field per member is saved into the group and its panels', async ({ page }) => {
        await open(page, '/editor.html?group=gnews&tab=layout', { state: fixture('editor-group') });
        await page.locator('.member-chip', { hasText: 'Name' }).click();
        await expect(page.getByText("Members with the same slot replace each other:")).toBeVisible();
        await page.getByLabel('Slot', { exact: true }).fill('lower');
        await page.keyboard.press('Control+s');
        await settle(page, 400);
        const state = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);
        expect(state.groups[0].members.find((m: { memberId: string }) => m.memberId === 'name').slot).toBe('lower');
        expect(state.panels.find((p: { id: string }) => p.id === 'pnews-name').group.slot).toBe('lower');
    });
});
