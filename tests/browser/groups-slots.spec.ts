import { expect, test } from '@playwright/test';
import { open, settle, STORAGE_KEY } from './helpers';

test.use({ viewport: { width: 420, height: 1000 } });

// Members that share a slot replace each other: putting one live takes the other off air.
test('lower thirds pair: the Live buttons are exclusive and the cards show the slot', async ({ page }) => {
    await open(page, '/config.html');
    await page.getByRole('button', { name: '+ From preset' }).click();
    await page.locator('.picker-item', { hasText: 'Lower thirds pair' }).click();
    await settle(page, 400);
    await expect(page.locator('.slot-chip')).toHaveText(['slot: name', 'slot: name']);
    const live = async () => (await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY)).panels.map((p: { display: boolean }) => p.display);
    await page.locator('.tally').nth(0).click();
    await settle(page, 300);
    expect(await live()).toEqual([true, false]);
    await page.locator('.tally').nth(1).click();
    await settle(page, 300);
    expect(await live()).toEqual([false, true]);
});

// The attached note on a card opens the editor on the Layout tab.
test('the attached note on a dock card opens the editor on the Layout tab', async ({ page }) => {
    await open(page, '/config.html');
    await page.getByRole('button', { name: '+ From preset' }).click();
    await page.locator('.picker-item', { hasText: 'News stack' }).click();
    await settle(page, 400);
    await page.locator('.attach-note').first().click();
    await page.waitForURL(/editor\.html\?group=preset:news-stack&panel=.*&tab=layout/);
    await expect(page.locator('#tab-layout')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.attach-section').first()).toBeVisible();
});
