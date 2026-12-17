import { expect, test } from '@playwright/test';
import { fixture, STORAGE_KEY } from './helpers';

// Real timers here: the loop of the ticker is a CSS animation that has to wrap by itself.
test.use({ viewport: { width: 1280, height: 720 } });

function tickerState() {
    const state = fixture('view-news-stack');
    state.panels = state.panels.filter((p: { id: string }) => p.id === 'pnews-ticker');
    const p = state.panels[0];
    delete p.group;
    delete p.design.layout.attach;
    p.design.animation.loop = true;
    p.design.animation.tickerSpeed = 600;
    p.content.tickerEntries = [
        { id: 'e1', text: 'First story', enabled: true },
        { id: 'e2', text: 'Second story', enabled: true },
    ];
    p.content.tickerItems = ['First story', 'Second story'];
    return state;
}

test('ticker edits wait for the loop to wrap; the track keeps scrolling', async ({ context, page }) => {
    const seed = JSON.stringify(tickerState());
    await context.addInitScript(([s, key]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, s); }, [seed, STORAGE_KEY]);
    const view = page;
    await view.goto('/view.html');
    const dock = await context.newPage();
    await dock.setViewportSize({ width: 420, height: 1000 });
    await dock.goto('/config.html');

    const track = view.locator('.ticker-track');
    const mark = () => track.evaluate((el) => { (el as unknown as { __mark?: number }).__mark = 1; });
    const time = () => track.evaluate((el) => Number(el.getAnimations()[0].currentTime));
    const text = () => track.evaluate((el) => (el.firstElementChild as HTMLElement).innerText);
    await expect(track).toBeVisible();
    await mark();
    expect(await text()).toContain('First story');

    // dock: the entries, both on air
    await dock.locator('.card-main').first().click();
    const rows = dock.locator('.entry');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0).locator('.entry-status')).toHaveText('On air', { timeout: 5000 });

    const t0 = await time();
    // edit the first entry and add a new one (it starts off), then switch it on
    await rows.nth(0).locator('input').fill('Edited story');
    await dock.getByRole('button', { name: '+ Add entry' }).click();
    await expect(rows).toHaveCount(3);
    await rows.nth(2).locator('input').fill('Brand new story');
    await rows.nth(2).getByRole('switch').click();
    await expect(rows.nth(0).locator('.entry-status')).toHaveText('Queued · next loop', { timeout: 3000 });
    await expect(rows.nth(2).locator('.entry-status')).toHaveText('Queued · next loop');

    // nothing on air changed, the element is the same and its animation kept running (not reset)
    await view.waitForTimeout(400);
    expect(await text()).not.toContain('Edited story');
    expect(await text()).not.toContain('Brand new story');
    expect(await track.evaluate((el) => (el as unknown as { __mark?: number }).__mark)).toBe(1);
    expect(await time()).toBeGreaterThan(t0);

    // after the wrap the next loop plays the latest entries
    await expect.poll(text, { timeout: 15000 }).toContain('Brand new story');
    expect(await text()).toContain('Edited story');
    expect(await track.evaluate((el) => (el as unknown as { __mark?: number }).__mark)).toBe(1);
    await expect(rows.nth(0).locator('.entry-status')).toHaveText('On air', { timeout: 5000 });
    await expect(rows.nth(2).locator('.entry-status')).toHaveText('On air');
});
