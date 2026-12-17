import { expect, test } from '@playwright/test';
import { BACKDROP, fixture, open, settle } from './helpers';

// Editing the ticker's height in the editor moves the boxes stacked on it in the view (the editor and the view share storage).
test('a taller ticker pushes the stacked boxes up in the view', async ({ context, page }) => {
    await page.setViewportSize({ width: 1440, height: 950 });
    await open(page, '/editor.html?panel=pnews-ticker', { state: fixture('view-news-stack') });
    const view = await context.newPage();
    await view.setViewportSize({ width: 1920, height: 1080 });
    await open(view, '/view.html', { backdrop: BACKDROP });
    const tops = () => view.locator('.panel').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    const before = await tops(); // ticker, name, tag
    expect(before[0]).toBe(944);
    expect(before[1]).toBeLessThan(before[0]);

    await page.locator('#tab-shape').click();
    await page.getByLabel('Height (0: auto)', { exact: true }).fill('260');
    await page.keyboard.press('Control+s');
    await settle(page, 400);
    await expect.poll(async () => { await settle(view, 400); return (await tops())[0]; }).toBe(820);
    const after = await tops();
    // the name box and the tag moved up by the same 124 px
    expect(before[1] - after[1]).toBe(124);
    expect(before[2] - after[2]).toBe(124);
});
