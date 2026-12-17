import { expect, test } from '@playwright/test';
import { BACKDROP, fixture, open, settle, STORAGE_KEY } from './helpers';

// Live view: a member that is off air collapses, and what hangs from it hangs from its target instead.
test('hidden members collapse in the view and the others glide back when it returns', async ({ context, page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    const state = fixture('view-news-stack');
    state.panels[1].display = false; // Name off air
    await open(page, '/view.html', { state, backdrop: BACKDROP });
    await settle(page, 600);
    const box = (id: string) => page.locator('.panel').nth(id === 'ticker' ? 0 : id === 'name' ? 1 : 2).evaluate((el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; });
    const ticker = await box('ticker');
    const tag = await box('tag');
    expect(ticker.top - tag.bottom).toBe(8); // Tag 8 px above the ticker, as if the name box did not exist

    // Name back on air: the tag moves up above it (with a transition)
    const dock = await context.newPage(); // the dock puts the name box on air
    await dock.setViewportSize({ width: 420, height: 1000 });
    await open(dock, '/config.html', { state });
    await dock.locator('.tally').nth(1).click();
    await expect.poll(async () => { await settle(page, 300); return (await box('tag')).bottom; }, { timeout: 8000 }).toBeLessThan(tag.bottom - 100);
    await settle(page, 600);
    const name = await box('name');
    expect(name.top - (await box('tag')).bottom).toBe(8);
    expect(ticker.top - name.bottom).toBe(16);
});
