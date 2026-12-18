import { expect, test, type Page } from '@playwright/test';
import { fixture, STORAGE_KEY } from './helpers';
import { startSampling, stopSampling } from './sampler';

// Real timers: the ticker is a conveyor driven by the animation frames. Editing, switching on and reordering entries in the dock
// reaches only text that is appended afterwards: no segment on screen ever changes its text, and new text comes in from the right edge.
test.use({ viewport: { width: 1280, height: 720 } });

function tickerState() {
    const state = fixture('view-news-stack');
    state.panels = state.panels.filter((p: { id: string }) => p.id === 'pnews-ticker');
    const p = state.panels[0];
    delete p.group;
    delete p.design.layout.attach;
    p.display = true;
    p.design.animation.loop = true;
    p.design.animation.tickerSpeed = 600;
    p.content.tickerEntries = [
        { id: 'e1', text: 'First story', enabled: true },
        { id: 'e2', text: 'Second story', enabled: true },
        { id: 'e3', text: 'Third story', enabled: false },
    ];
    p.content.tickerItems = ['First story', 'Second story'];
    return state;
}

async function setup(context: import('@playwright/test').BrowserContext) {
    const seed = JSON.stringify(tickerState());
    await context.addInitScript(([s, key]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, s); }, [seed, STORAGE_KEY]);
    const view = await context.newPage();
    await view.goto('/view.html');
    const dock = await context.newPage();
    await dock.setViewportSize({ width: 420, height: 1000 });
    await dock.goto('/config.html');
    await view.bringToFront();
    await dock.locator('.card-main').first().click();
    const rows = dock.locator('.entry');
    await expect(rows).toHaveCount(3);
    return { view, dock, rows };
}

const status = (rows: ReturnType<Page['locator']>, i: number) => rows.nth(i).locator('.entry-status');

test('ticker edits reach only newly appended text; nothing on screen changes and new text comes in from the right edge', async ({ context }) => {
    const { view, dock, rows } = await setup(context);
    await expect(status(rows, 0)).toHaveText('On air', { timeout: 10000 });
    await expect(status(rows, 1)).toHaveText('On air');
    await expect(status(rows, 2)).toHaveText('Off');
    await startSampling(view);

    // edit the first entry, switch the third on, and move the second above the first
    await rows.nth(0).locator('input').fill('Edited story');
    await rows.nth(2).getByRole('switch').click();
    await rows.nth(1).getByRole('button', { name: 'Move up' }).click();
    await expect(status(rows, 1)).toHaveText('Queued · next pass', { timeout: 3000 }); // the edited one, now second
    await expect(status(rows, 2)).toHaveText('Queued · next pass');

    // the new text arrives on its own after what is already queued; the dock goes from Queued to On air
    await expect(status(rows, 1)).toHaveText('On air', { timeout: 20000 });
    await expect(status(rows, 2)).toHaveText('On air', { timeout: 20000 });
    await view.waitForTimeout(500);
    const frames = await stopSampling(view);

    // 1. no segment ever changed its text while it existed
    const texts = new Map<string, string>();
    for (const f of frames) {
        for (const s of f.segments) {
            const was = texts.get(s.key);
            if (was === undefined) texts.set(s.key, s.text);
            else expect(s.text, `segment ${s.key} changed its text`).toBe(was);
        }
    }
    // 2. every segment, when it first showed up, was at or past the right edge of the visible area (so also the new text)
    const seen = new Set<string>(frames[0].segments.map((s) => s.key)); // the ones that were there when sampling began
    for (const f of frames) {
        for (const s of f.segments) {
            if (seen.has(s.key)) continue;
            seen.add(s.key);
            expect(s.left, `segment ${s.key} "${s.text}" appeared inside the visible area`).toBeGreaterThanOrEqual(f.areaRight - 1);
        }
    }
    const all = [...texts.values()];
    expect(all).toContain('Edited story');
    expect(all).toContain('Third story');
    expect(all).toContain('First story'); // the old text kept scrolling past until it was gone: it was not swapped
    // the track kept moving the whole time (segments only ever move left)
    const lefts = new Map<string, number>();
    for (const f of frames) {
        for (const s of f.segments) {
            const before = lefts.get(s.key);
            if (before !== undefined) expect(s.left).toBeLessThanOrEqual(before + 0.01);
            lefts.set(s.key, s.left);
        }
    }
});

test('ticker: with every entry switched off the track drains and stays empty; switching one on brings it in from the right edge', async ({ context }) => {
    const { view, rows } = await setup(context);
    await expect(status(rows, 0)).toHaveText('On air', { timeout: 10000 });
    await rows.nth(0).getByRole('switch').click();
    await rows.nth(1).getByRole('switch').click();
    await expect(view.locator('.ticker-item[data-key]')).toHaveCount(0, { timeout: 15000 });
    await expect(status(rows, 0)).toHaveText('Off');
    await view.waitForTimeout(500);
    await expect(view.locator('.ticker-item[data-key]')).toHaveCount(0);
    await startSampling(view);
    await rows.nth(1).getByRole('switch').click();
    await expect(status(rows, 1)).toHaveText('On air', { timeout: 10000 });
    const frames = await stopSampling(view);
    const first = frames.find((f) => f.segments.length)!;
    expect(first.segments[0].text).toBe('Second story');
    expect(first.segments[0].left).toBeGreaterThanOrEqual(first.areaRight - 1);
});
