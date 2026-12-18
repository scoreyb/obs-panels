import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { fixture, STORAGE_KEY } from './helpers';
import { firstWhere, startSampling, stopSampling, visible, type Frame } from './sampler';

// The view's director orders what viewers see: the incoming panel stays invisible until the outgoing one is gone, and a panel
// switched on or off in the middle of an animation turns around without jumping. Real time and a frame sampler, no fake clock.

const SLIDE = { in: 'slide', out: 'mirror', duration: 600, easing: 'linear', stagger: 0, loop: false, tickerSpeed: 120 };

/** three ungrouped panels from the preset fixture (classic, ribbon, glass: the cue goes in that order), all with the same plain slide */
function seed(live: string[], animation: Record<string, unknown> = SLIDE) {
    const state = fixture('presets');
    const wanted = ['preset-classic', 'preset-ribbon', 'preset-glass'];
    state.panels = state.panels.filter((p: { id: string }) => wanted.includes(p.id));
    for (const p of state.panels) {
        p.display = live.includes(p.id);
        p.design.animation = { ...p.design.animation, ...animation };
    }
    return state;
}

async function open(context: BrowserContext, state: unknown): Promise<{ dock: Page; view: Page }> {
    await context.addInitScript(([s, key]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, s); }, [JSON.stringify(state), STORAGE_KEY]);
    const view = await context.newPage();
    await view.setViewportSize({ width: 1280, height: 720 });
    await view.goto('/view.html');
    const dock = await context.newPage();
    await dock.setViewportSize({ width: 420, height: 1000 });
    await dock.goto('/config.html');
    await view.bringToFront();
    await view.waitForTimeout(1200);
    return { dock, view };
}

const card = (dock: Page, id: string) => dock.locator(`.card[data-id="${id}"]`);
const tally = (dock: Page, id: string) => card(dock, id).locator('.tally');

test('Next cue: the incoming panel stays invisible until the outgoing one is gone', async ({ context }) => {
    const { dock, view } = await open(context, seed(['preset-classic']));
    const height = async () => (await card(dock, 'preset-classic').boundingBox())!.height;
    const rest = await height();
    await startSampling(view);
    await dock.getByRole('button', { name: /NEXT CUE/ }).click();
    await view.waitForTimeout(400);
    // while the outgoing exit plays, the dock says why the next panel is not there yet
    await expect(card(dock, 'preset-classic').locator('.phase-note')).toHaveText('Leaving…');
    await expect(card(dock, 'preset-ribbon').locator('.phase-note')).toHaveText('Coming on…');
    expect(await height()).toBe(rest); // the note joins the meta line: the card does not change height
    await view.waitForTimeout(1600);
    const frames = await stopSampling(view);

    const outStart = firstWhere(frames, (f) => !visible(f, 'preset-classic'), 1);
    const gone = firstWhere(frames, (f) => !visible(f, 'preset-classic'));
    const inShown = firstWhere(frames, (f) => visible(f, 'preset-ribbon'));
    expect(gone).toBeGreaterThan(10); // the exit really played, it did not vanish at once
    expect(inShown).toBeGreaterThanOrEqual(gone);
    expect(outStart).toBeGreaterThanOrEqual(0);
    expect(frames[frames.length - 1].panels.find((p) => p.id === 'preset-ribbon')!.opacity).toBe(1);
    await expect(card(dock, 'preset-ribbon').locator('.phase-note')).toHaveCount(0);
});

test('Next cue twice: each incoming panel waits for the one before it, whatever its animation', async ({ context }) => {
    const { dock, view } = await open(context, seed(['preset-classic']));
    await startSampling(view);
    await dock.getByRole('button', { name: /NEXT CUE/ }).click(); // classic -> ribbon
    await view.waitForTimeout(1500);
    await dock.getByRole('button', { name: /NEXT CUE/ }).click(); // ribbon -> glass
    await view.waitForTimeout(1800);
    const frames = await stopSampling(view);
    const ribbonSeen = firstWhere(frames, (f) => visible(f, 'preset-ribbon'));
    expect(ribbonSeen).toBeGreaterThanOrEqual(0);
    const ribbonGone = firstWhere(frames, (f) => !visible(f, 'preset-ribbon'), ribbonSeen);
    const glassSeen = firstWhere(frames, (f) => visible(f, 'preset-glass'));
    expect(ribbonGone).toBeGreaterThan(ribbonSeen);
    expect(glassSeen).toBeGreaterThanOrEqual(ribbonGone);
});

test('Clear all, then Live: the panel put live during the exits waits until they are all gone', async ({ context }) => {
    const { dock, view } = await open(context, seed(['preset-classic', 'preset-ribbon']));
    await startSampling(view);
    await dock.getByRole('button', { name: 'Clear all' }).click();
    await view.waitForTimeout(200);
    await tally(dock, 'preset-glass').click();
    await view.waitForTimeout(2200);
    const frames = await stopSampling(view);
    const bothGone = firstWhere(frames, (f) => !visible(f, 'preset-classic') && !visible(f, 'preset-ribbon'));
    const glassSeen = firstWhere(frames, (f) => visible(f, 'preset-glass'));
    expect(bothGone).toBeGreaterThan(5); // the exits played
    expect(glassSeen).toBeGreaterThanOrEqual(bothGone);
    // the two that were live left together, not one after the other
    const classicGone = firstWhere(frames, (f) => !visible(f, 'preset-classic'));
    const ribbonGone = firstWhere(frames, (f) => !visible(f, 'preset-ribbon'));
    expect(Math.abs(classicGone - ribbonGone)).toBeLessThan(8);
});

/** the biggest frame-to-frame change of a panel's opacity and position while it was in view */
function jumps(frames: Frame[], id: string) {
    let opacity = 0;
    let x = 0;
    for (let i = 1; i < frames.length; i++) {
        const a = frames[i - 1].panels.find((p) => p.id === id)!;
        const b = frames[i].panels.find((p) => p.id === id)!;
        if (!a.shown || !b.shown) continue;
        opacity = Math.max(opacity, Math.abs(b.opacity - a.opacity));
        x = Math.max(x, Math.abs(b.left - a.left));
    }
    return { opacity, x };
}

test('interruption: switching a panel off in the middle of its entrance turns it around without a jump', async ({ context }) => {
    const { dock, view } = await open(context, seed([], { ...SLIDE, duration: 1500 }));
    await startSampling(view);
    await tally(dock, 'preset-classic').click();
    await view.waitForTimeout(650);
    const mid = await view.evaluate(() => Number(getComputedStyle(document.querySelector('.slot[data-panel="preset-classic"] .panel')!).opacity));
    expect(mid).toBeGreaterThan(0.1);
    expect(mid).toBeLessThan(0.9);
    await tally(dock, 'preset-classic').click();
    await view.waitForTimeout(2200);
    const frames = await stopSampling(view);
    const j = jumps(frames, 'preset-classic');
    expect(j.opacity).toBeLessThan(0.12);
    expect(j.x).toBeLessThan(15);
    const last = frames[frames.length - 1].panels.find((p) => p.id === 'preset-classic')!;
    expect(last.shown).toBe(false);
    // it went back the way it came: its opacity never exceeded where the entrance had got to by much
    const peak = Math.max(...frames.map((f) => f.panels.find((p) => p.id === 'preset-classic')!).filter((p) => p.shown).map((p) => p.opacity));
    expect(peak).toBeLessThan(0.95);
});

test('interruption: switching a panel on in the middle of its exit brings it back without a jump', async ({ context }) => {
    const { dock, view } = await open(context, seed(['preset-classic'], { ...SLIDE, duration: 1500 }));
    await startSampling(view);
    await tally(dock, 'preset-classic').click();
    await view.waitForTimeout(650);
    await expect(card(dock, 'preset-classic').locator('.phase-note')).toHaveText('Leaving…');
    await tally(dock, 'preset-classic').click();
    await view.waitForTimeout(2200);
    const frames = await stopSampling(view);
    const j = jumps(frames, 'preset-classic');
    expect(j.opacity).toBeLessThan(0.12);
    expect(j.x).toBeLessThan(15);
    const last = frames[frames.length - 1].panels.find((p) => p.id === 'preset-classic')!;
    expect(last.shown).toBe(true);
    expect(last.opacity).toBe(1);
    await expect(card(dock, 'preset-classic').locator('.phase-note')).toHaveCount(0);
});

test('interruption: Next cue pressed again while the first one is still playing never shows two panels', async ({ context }) => {
    const { dock, view } = await open(context, seed(['preset-classic'], { ...SLIDE, duration: 1000 }));
    await startSampling(view);
    await dock.getByRole('button', { name: /NEXT CUE/ }).click(); // classic leaves, ribbon is next
    await view.waitForTimeout(500);
    await dock.getByRole('button', { name: /NEXT CUE/ }).click(); // ribbon is now the one on air (still waiting), glass is next
    await view.waitForTimeout(3500);
    const frames = await stopSampling(view);
    // ribbon was wanted for a moment but never got to start, and glass ends up alone on air
    const last = frames[frames.length - 1];
    expect(visible(last, 'preset-glass')).toBe(true);
    expect(visible(last, 'preset-classic')).toBe(false);
    expect(visible(last, 'preset-ribbon')).toBe(false);
    const classicGone = firstWhere(frames, (f) => !visible(f, 'preset-classic'));
    expect(firstWhere(frames, (f) => visible(f, 'preset-ribbon'))).toBe(-1);
    expect(firstWhere(frames, (f) => visible(f, 'preset-glass'))).toBeGreaterThanOrEqual(classicGone);
});
