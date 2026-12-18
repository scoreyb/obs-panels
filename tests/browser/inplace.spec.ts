import { expect, test } from '@playwright/test';
import { fixture, open, settle, STORAGE_KEY } from './helpers';

// A change to a live panel's settings or text is patched into the view in place: the ticker keeps scrolling (same segments, no reset).

test('dock tool settings change the view text without restarting the ticker', async ({ page, context }) => {
    const state = fixture('presets');
    const p = state.panels.find((x: { id: string }) => x.id === 'preset-ticker');
    p.display = false;
    p.design.tools = [{ id: 'clock', kind: 'clock', format: '24h', seconds: false, panelSettings: ['format', 'seconds'] }];
    p.content.label = 'LIVE {clock.time}';
    state.panels = [p];
    await open(page, '/view.html', { state });
    const dock = await context.newPage();
    await dock.setViewportSize({ width: 420, height: 1000 });
    await dock.goto('/config.html');
    await settle(dock, 400);
    await dock.click('.card-main');
    await dock.click('.tally');
    await settle(page, 1500);

    const probe = () => page.evaluate(() => {
        const item = document.querySelector('.ticker-item[data-key]') as HTMLElement & { __mark?: number };
        item.__mark ??= Math.random();
        const track = document.querySelector('.ticker-track') as HTMLElement;
        return { label: document.querySelector('.ticker-label')!.textContent, mark: item.__mark, travel: -new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 };
    });
    const before = await probe();
    expect(before.label).toBe('LIVE 12:00');

    await dock.selectOption('.card-body select', '12h');
    await settle(page, 400);
    await dock.locator('.card-body input[type=checkbox]').check();
    await settle(page, 400);
    await page.waitForTimeout(300);
    const after = await probe();
    expect(after.label).toMatch(/^LIVE 12:00:\d\d PM$/);
    expect(after.mark).toBe(before.mark);
    expect(after.travel).toBeGreaterThanOrEqual(before.travel);
    expect(JSON.parse((await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY))!).panels[0].content.toolSettings.clock).toEqual({ format: '12h', seconds: true });
});
