import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { fixture, STORAGE_KEY } from './helpers';

// Dock: the lock on a card (Next cue and Clear all skip it), dragging cards to reorder, and auto-hide counting from the end of the
// entrance. Real time; the dock and the view share storage within the context.

const IDS = ['preset-classic', 'preset-ribbon', 'preset-glass', 'preset-neon'];

function seed(live: string[], tweak: (p: { id: string; autoHide: number; design: { animation: Record<string, unknown> } }) => void = () => {}) {
    const state = fixture('presets');
    state.panels = IDS.map((id) => state.panels.find((p: { id: string }) => p.id === id));
    for (const p of state.panels) {
        p.display = live.includes(p.id);
        tweak(p);
    }
    state.cue = 0;
    return state;
}

async function boot(context: BrowserContext, state: unknown, view = false) {
    await context.addInitScript(([s, key]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, s); }, [JSON.stringify(state), STORAGE_KEY]);
    let v: Page | null = null;
    if (view) {
        v = await context.newPage();
        await v.setViewportSize({ width: 1280, height: 720 });
        await v.goto('/view.html');
    }
    const dock = await context.newPage();
    await dock.setViewportSize({ width: 420, height: 1000 });
    await dock.goto('/config.html');
    await v?.bringToFront();
    return { dock, view: v };
}

const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), STORAGE_KEY);
const card = (dock: Page, id: string) => dock.locator(`.card[data-id="${id}"]`);
const order = async (dock: Page) => (await stored(dock)).panels.map((p: { id: string }) => p.id);
const liveIds = async (dock: Page) => (await stored(dock)).panels.filter((p: { display: boolean }) => p.display).map((p: { id: string }) => p.id);

test('lock: Next cue skips locked panels entirely and Clear all leaves them on air', async ({ context }) => {
    const { dock } = await boot(context, seed(['preset-classic']));
    await card(dock, 'preset-classic').locator('.lock').click();
    await card(dock, 'preset-ribbon').locator('.lock').click();
    await expect(card(dock, 'preset-classic').locator('.lock')).toHaveAttribute('aria-pressed', 'true');
    await expect(card(dock, 'preset-classic').locator('.lock-badge')).toBeVisible();
    await expect(card(dock, 'preset-ribbon').locator('.lock-badge')).toHaveCount(0); // not live: no badge
    await expect(dock.locator('.live-info')).toHaveText('1 of 4 live · 2 locked');
    await expect(dock.locator('.cue-text')).toContainText('Glass'); // ribbon is locked, so glass is next

    await dock.getByRole('button', { name: /NEXT CUE/ }).click();
    await expect.poll(() => liveIds(dock)).toEqual(['preset-classic', 'preset-glass']); // classic was not hidden, ribbon was not cued
    await dock.getByRole('button', { name: /NEXT CUE/ }).click();
    await expect.poll(() => liveIds(dock)).toEqual(['preset-classic', 'preset-neon']);
    await dock.getByRole('button', { name: 'Clear all' }).click();
    await expect.poll(() => liveIds(dock)).toEqual(['preset-classic']);
    await expect(dock.getByRole('button', { name: 'Clear all' })).toBeDisabled();
    // unlocking makes it ordinary again
    await card(dock, 'preset-classic').locator('.lock').click();
    await expect(dock.getByRole('button', { name: 'Clear all' })).toBeEnabled();
    expect((await stored(dock)).panels[0].locked).toBeUndefined();
});

test('lock: the button has its tooltip and survives a reload', async ({ context }) => {
    const { dock } = await boot(context, seed([]));
    await expect(card(dock, 'preset-glass').locator('.lock')).toHaveAttribute('title', 'Locked: Next cue and Clear all skip this panel');
    await card(dock, 'preset-glass').locator('.lock').click();
    await dock.reload();
    await expect(card(dock, 'preset-glass').locator('.lock')).toHaveAttribute('aria-pressed', 'true');
});

async function drag(dock: Page, id: string, toId: string, below: boolean, release = true) {
    const grip = await card(dock, id).locator('.drag').boundingBox();
    const target = (await card(dock, toId).boundingBox())!;
    await dock.mouse.move(grip!.x + 8, grip!.y + grip!.height / 2);
    await dock.mouse.down();
    await dock.mouse.move(grip!.x + 8, grip!.y + grip!.height / 2 + 20, { steps: 3 });
    await dock.mouse.move(grip!.x + 8, target.y + (below ? target.height * 0.9 : target.height * 0.1), { steps: 10 });
    if (release) await dock.mouse.up();
}

test('drag: a card dragged from 1 to 3 shows a placeholder and lands there with one write', async ({ context }) => {
    const { dock } = await boot(context, seed([]));
    const rev = (await stored(dock)).rev;
    await drag(dock, 'preset-classic', 'preset-glass', true, false);
    await expect(dock.locator('.drop-slot')).toHaveCount(1);
    await expect(card(dock, 'preset-classic')).toHaveClass(/dragging/);
    // the state is untouched while dragging
    expect(await order(dock)).toEqual(IDS);
    expect((await stored(dock)).rev).toBe(rev);
    // the placeholder sits where the card will land: between glass and neon
    const slot = (await dock.locator('.drop-slot').boundingBox())!;
    const glass = (await card(dock, 'preset-glass').boundingBox())!;
    expect(slot.y).toBeGreaterThan(glass.y);
    await dock.mouse.up();
    await expect(dock.locator('.drop-slot')).toHaveCount(0);
    expect(await order(dock)).toEqual(['preset-ribbon', 'preset-glass', 'preset-classic', 'preset-neon']);
    await expect(dock.locator('.num').first()).toHaveText('01');
    const after = (await stored(dock)).rev;
    expect(after).not.toBe(rev);
});

test('drag: Esc cancels and nothing is written; a short press does not move anything', async ({ context }) => {
    const { dock } = await boot(context, seed([]));
    const rev = (await stored(dock)).rev;
    await drag(dock, 'preset-classic', 'preset-glass', true, false);
    await expect(dock.locator('.drop-slot')).toHaveCount(1);
    await dock.keyboard.press('Escape');
    await expect(dock.locator('.drop-slot')).toHaveCount(0);
    await dock.mouse.up();
    expect(await order(dock)).toEqual(IDS);
    expect((await stored(dock)).rev).toBe(rev);
    const grip = (await card(dock, 'preset-ribbon').locator('.drag').boundingBox())!;
    await dock.mouse.click(grip.x + 8, grip.y + 10);
    expect((await stored(dock)).rev).toBe(rev);
});

test('drag: the keyboard buttons still reorder', async ({ context }) => {
    const { dock } = await boot(context, seed([]));
    await card(dock, 'preset-ribbon').locator('.card-main').click();
    await dock.getByRole('button', { name: 'Move down' }).click();
    expect(await order(dock)).toEqual(['preset-classic', 'preset-glass', 'preset-ribbon', 'preset-neon']);
});

test('auto-hide counts from when the entrance has finished, not from when Next cue was pressed', async ({ context }) => {
    const state = seed(['preset-classic'], (p) => {
        p.design.animation = { ...p.design.animation, in: 'slide', out: 'mirror', duration: 1000, easing: 'linear', stagger: 0 };
        if (p.id === 'preset-ribbon') p.autoHide = 2;
    });
    const { dock, view } = await boot(context, state, true);
    await view!.waitForTimeout(1200);
    const shown = () => view!.evaluate(() => getComputedStyle(document.querySelector('.slot[data-panel="preset-ribbon"]')!).visibility !== 'hidden' && getComputedStyle(document.querySelector('.slot[data-panel="preset-ribbon"]')!).display !== 'none');
    await dock.getByRole('button', { name: /NEXT CUE/ }).click(); // classic leaves for 1 s, then ribbon enters for 1 s, then it stays 2 s
    await view!.waitForTimeout(1500);
    expect(await shown()).toBe(true);
    await view!.waitForTimeout(1900); // 3.4 s after the click: counted from the click it would be gone by now (2 s + its exit)
    expect(await shown()).toBe(true);
    expect(await liveIds(dock)).toEqual(['preset-ribbon']);
    await expect.poll(() => liveIds(dock), { timeout: 4000 }).toEqual([]); // switched off about 4 s after the click
    await expect.poll(shown, { timeout: 4000 }).toBe(false);
});

test('a locked panel holding a slot disables its slot mate: no LIVE, a note, and Next cue skips it; unlocking re-enables', async ({ context }) => {
    const { dock } = await boot(context, { ...seed([]), panels: [] });
    await dock.getByRole('button', { name: '+ From preset' }).click();
    await dock.locator('.picker-item', { hasText: 'Lower thirds pair' }).click();
    const first = dock.locator('.card').nth(0);
    const second = dock.locator('.card').nth(1);
    await first.locator('.tally').click();
    await first.locator('.lock').click();
    await expect(second.locator('.tally')).toHaveAttribute('aria-disabled', 'true');
    await expect(second.locator('.tally')).toHaveAttribute('title', /^Slot held by locked /);
    await expect(second.locator('.meta')).toContainText('Slot held by locked');
    await second.locator('.tally').click({ force: true }); // Playwright would wait for it to be enabled
    expect(await liveIds(dock)).toHaveLength(1);
    await expect(dock.locator('.cue-text')).toContainText('Nothing to cue');
    await first.locator('.lock').click();
    await expect(second.locator('.tally')).toHaveAttribute('aria-disabled', 'false');
    await second.locator('.tally').click();
    await expect(second.locator('.tally')).toHaveAttribute('aria-pressed', 'true');
});

test('locking a live panel takes its live slot mates off air in the same write', async ({ context }) => {
    const { dock } = await boot(context, { ...seed([]), panels: [] });
    await dock.getByRole('button', { name: '+ From preset' }).click();
    await dock.locator('.picker-item', { hasText: 'Lower thirds pair' }).click();
    // an older dock may have left both live: write that state and reload
    await dock.evaluate((k) => {
        const s = JSON.parse(localStorage.getItem(k)!);
        s.panels.forEach((p: { display: boolean }) => (p.display = true));
        s.rev += 1;
        localStorage.setItem(k, JSON.stringify(s));
    }, STORAGE_KEY);
    await dock.reload();
    expect(await liveIds(dock)).toHaveLength(2);
    const rev = (await stored(dock)).rev;
    await dock.locator('.card').nth(0).locator('.lock').click();
    await expect.poll(async () => (await stored(dock)).rev).not.toBe(rev);
    const after = await stored(dock);
    expect(after.panels.map((p: { display: boolean; locked?: boolean }) => [p.display, !!p.locked])).toEqual([[true, true], [false, false]]);
});
