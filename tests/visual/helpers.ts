import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

export const T0 = Date.parse('2026-03-14T12:00:00Z');
export const STORAGE_KEY = 'obsPanels.state.v1';

export const fixture = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));

/** Backdrops behind the view (OBS shows video there); copied from the app so shots are readable. */
export const BACKDROP = 'linear-gradient(160deg, #3a4250, #1a1e26)';

interface Opts {
    state?: unknown;          // seeded into localStorage before the page script runs
    storage?: Record<string, string>; // extra localStorage entries
    backdrop?: string;        // CSS background for the page (view.html is transparent)
    advance?: number;         // ms of fake time to run after load (default 1000)
}

/**
 * Open a page with deterministic input: fresh context (isolated storage), seeded state, seeded Math.random,
 * and a fake clock that is paused at T0 so timers only fire when we advance it.
 */
export async function open(page: Page, url: string, o: Opts = {}) {
    const seed = { state: o.state ?? null, storage: o.storage ?? {} };
    await page.addInitScript(([seedJson, key]) => {
        const s = JSON.parse(seedJson as string);
        if (s.state) localStorage.setItem(key as string, JSON.stringify(s.state));
        for (const [k, v] of Object.entries(s.storage)) localStorage.setItem(k, v as string);
        let a = 123456789;
        Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }, [JSON.stringify(seed), STORAGE_KEY]);
    await page.clock.install({ time: T0 - 1000 });
    await page.clock.pauseAt(T0);
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    if (o.backdrop) await page.addStyleTag({ content: `html{min-height:100vh;background:${o.backdrop} !important}body{background:transparent !important}` });
    await settle(page, o.advance ?? 1000);
}

/** Run fake timers and let finite animations end so the page is at rest. */
export async function settle(page: Page, ms = 600) {
    for (let i = 0; i < 4; i++) {
        await page.clock.runFor(ms / 4);
        await page.evaluate(() => document.getAnimations().forEach((a) => { try { if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish(); } catch { /* ignore */ } }));
    }
    await page.clock.runFor(200);
}

/** Take the screenshot named `name` (file: __screenshots__/<name>.png). */
export async function shot(page: Page, name: string, opts: Parameters<ReturnType<typeof expect<Page>>['toHaveScreenshot']>[1] = {}) {
    await expect(page).toHaveScreenshot(name + '.png', opts);
}
