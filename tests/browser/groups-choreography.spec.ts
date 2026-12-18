import { expect, test, type BrowserContext, type Page } from '@playwright/test';

// The view plays a group's show/hide steps one after another (real time: these watch animations, so no fake clock).

interface Sample { t: number; slots: { vis: string; top: number }[] }

async function setup(context: BrowserContext, preset: string, live: number[]) {
    const dock = await context.newPage();
    await dock.setViewportSize({ width: 420, height: 1000 });
    await dock.goto('/config.html');
    await dock.getByRole('button', { name: '+ From preset' }).click();
    await dock.locator('.picker-item', { hasText: preset }).click();
    for (const i of live) await dock.locator('.tally').nth(i).click();
    const view = await context.newPage();
    await view.setViewportSize({ width: 1920, height: 1080 });
    await view.goto('/view.html');
    await view.waitForTimeout(1500);
    return { dock, view };
}

async function record(view: Page, action: () => Promise<unknown>, ms = 3000): Promise<Sample[]> {
    await view.evaluate(() => {
        const w = window as unknown as { __s: unknown[]; __run: boolean };
        w.__s = [];
        w.__run = true;
        const tick = () => {
            if (!w.__run) return;
            const slots = [...document.querySelectorAll('.container > .slot')].map((s) => ({
                vis: getComputedStyle(s).visibility === 'hidden' || getComputedStyle(s).display === 'none' ? 'hidden' : 'visible',
                top: Math.round((s.firstElementChild as HTMLElement).getBoundingClientRect().top * 10) / 10,
            }));
            w.__s.push({ t: performance.now(), slots });
            requestAnimationFrame(tick);
        };
        tick();
    });
    await action();
    await view.waitForTimeout(ms);
    return view.evaluate(() => { (window as unknown as { __run: boolean }).__run = false; return (window as unknown as { __s: Sample[] }).__s; });
}

const firstWhere = (s: Sample[], f: (x: Sample) => boolean) => s.findIndex(f);

test('slot swap: Host does not appear until Guest has finished leaving', async ({ context }) => {
    const { dock, view } = await setup(context, 'Lower thirds pair', [0]);
    const s = await record(view, () => dock.locator('.tally').nth(1).click());
    const guestGone = firstWhere(s, (x) => x.slots[0].vis === 'hidden');
    const hostShown = firstWhere(s, (x) => x.slots[1].vis === 'visible');
    expect(guestGone).toBeGreaterThan(5); // the exit really played (Guest stayed visible for a while)
    expect(hostShown).toBeGreaterThanOrEqual(guestGone);
    expect(s.slice(0, guestGone).every((x) => x.slots[1].vis === 'hidden')).toBe(true);
});

test('hide Name: Tag stays put until Name has finished leaving, then glides down', async ({ context }) => {
    const { dock, view } = await setup(context, 'News stack', [0, 1, 2]);
    const s = await record(view, () => dock.locator('.tally').nth(1).click());
    const nameGone = firstWhere(s, (x) => x.slots[1].vis === 'hidden');
    const tag0 = s[0].slots[2].top;
    const tagMoved = firstWhere(s, (x) => Math.abs(x.slots[2].top - tag0) > 0.5);
    expect(nameGone).toBeGreaterThan(5);
    expect(tagMoved).toBeGreaterThanOrEqual(nameGone - 1);
    expect(s.at(-1)!.slots[2].top).toBeGreaterThan(tag0 + 100);
    expect(s.slice(0, nameGone).every((x) => Math.abs(x.slots[2].top - tag0) <= 0.5)).toBe(true);
});

test('show Name: Tag moves out of the way first, then Name enters', async ({ context }) => {
    const { dock, view } = await setup(context, 'News stack', [0, 2]);
    const s = await record(view, () => dock.locator('.tally').nth(1).click());
    const tag0 = s[0].slots[2].top;
    const tagEnd = s.at(-1)!.slots[2].top;
    expect(tagEnd).toBeLessThan(tag0 - 100);
    const tagMoved = firstWhere(s, (x) => Math.abs(x.slots[2].top - tag0) > 0.5);
    const nameShown = firstWhere(s, (x) => x.slots[1].vis === 'visible');
    expect(tagMoved).toBeGreaterThanOrEqual(0);
    expect(nameShown).toBeGreaterThan(tagMoved);
    // the glide is done (within a pixel) when the entrance starts
    expect(Math.abs(s[nameShown].slots[2].top - tagEnd)).toBeLessThan(2);
});
