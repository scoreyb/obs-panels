import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { fixture, STORAGE_KEY } from './helpers';

// Dock undo and redo: buttons, shortcuts, typing coalescing, one step per drag, and changes from elsewhere left alone.

const IDS = ['preset-classic', 'preset-ribbon', 'preset-glass', 'preset-neon'];

function seed() {
    const state = fixture('presets');
    state.panels = IDS.map((id) => state.panels.find((p: { id: string }) => p.id === id));
    for (const p of state.panels) p.display = false;
    state.cue = 0;
    return state;
}

async function dockOf(context: BrowserContext): Promise<Page> {
    const dock = await context.newPage();
    await dock.setViewportSize({ width: 420, height: 1000 });
    await dock.goto('/config.html');
    return dock;
}
async function boot(context: BrowserContext) {
    await context.addInitScript(([s, key]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, s); }, [JSON.stringify(seed()), STORAGE_KEY]);
    return dockOf(context);
}

const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), STORAGE_KEY);
const liveIds = async (p: Page) => (await stored(p)).panels.filter((x: { display: boolean }) => x.display).map((x: { id: string }) => x.id);
const order = async (p: Page) => (await stored(p)).panels.map((x: { id: string }) => x.id);
const card = (p: Page, id: string) => p.locator(`.card[data-id="${id}"]`);
const undo = (p: Page) => p.getByRole('button', { name: 'Undo', exact: true });
const redo = (p: Page) => p.getByRole('button', { name: 'Redo', exact: true });

test('buttons: disabled when empty, tooltip names the step, Live undoes and redoes', async ({ context }) => {
    const dock = await boot(context);
    await expect(undo(dock)).toBeDisabled();
    await expect(redo(dock)).toBeDisabled();
    await card(dock, 'preset-glass').locator('.tally').click();
    await expect.poll(() => liveIds(dock)).toEqual(['preset-glass']);
    await expect(undo(dock)).toBeEnabled();
    await expect(undo(dock)).toHaveAttribute('title', /^Undo: Live · /);
    await undo(dock).click();
    await expect.poll(() => liveIds(dock)).toEqual([]);
    await expect(undo(dock)).toBeDisabled();
    await expect(redo(dock)).toHaveAttribute('title', /^Redo: Live · /);
    await redo(dock).click();
    await expect.poll(() => liveIds(dock)).toEqual(['preset-glass']);
    // Next cue and Clear all are steps too
    await dock.getByRole('button', { name: /NEXT CUE/ }).click();
    await dock.getByRole('button', { name: 'Clear all' }).click();
    await expect.poll(() => liveIds(dock)).toEqual([]);
    await undo(dock).click();
    await expect.poll(() => liveIds(dock)).toHaveLength(1);
    await undo(dock).click();
    await expect.poll(() => liveIds(dock)).toEqual(['preset-glass']);
});

test('shortcuts: Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y; a text field keeps its own undo', async ({ context }) => {
    const dock = await boot(context);
    await card(dock, 'preset-classic').locator('.tally').click();
    await expect.poll(() => liveIds(dock)).toEqual(['preset-classic']);
    await dock.keyboard.press('Control+z');
    await expect.poll(() => liveIds(dock)).toEqual([]);
    await dock.keyboard.press('Control+Shift+z');
    await expect.poll(() => liveIds(dock)).toEqual(['preset-classic']);
    await dock.keyboard.press('Control+z');
    await expect.poll(() => liveIds(dock)).toEqual([]);
    await dock.keyboard.press('Control+y');
    await expect.poll(() => liveIds(dock)).toEqual(['preset-classic']);
    // in a text field the dock does not undo
    await card(dock, 'preset-ribbon').locator('.card-main').click();
    const name = dock.getByLabel('Name', { exact: true });
    await name.click();
    await name.press('Control+z');
    expect(await liveIds(dock)).toEqual(['preset-classic']);
    await expect(redo(dock)).toBeDisabled();
});

test('typing in one field is one step; undo restores the text before it', async ({ context }) => {
    const dock = await boot(context);
    await card(dock, 'preset-classic').locator('.card-main').click();
    const title = dock.getByLabel('Title', { exact: true });
    const before = await title.inputValue();
    await title.fill('');
    await title.pressSequentially('Hello there', { delay: 40 });
    await expect.poll(async () => (await stored(dock)).panels[0].content.title).toBe('Hello there');
    await dock.waitForTimeout(400);
    await undo(dock).click();
    await expect.poll(async () => (await stored(dock)).panels[0].content.title).toBe(before);
    await expect(undo(dock)).toBeDisabled(); // the whole typing was one step
    await redo(dock).click();
    await expect.poll(async () => (await stored(dock)).panels[0].content.title).toBe('Hello there');
});

test('a drag is one step; undo puts the order back', async ({ context }) => {
    const dock = await boot(context);
    const grip = (await card(dock, 'preset-classic').locator('.drag').boundingBox())!;
    const target = (await card(dock, 'preset-glass').boundingBox())!;
    await dock.mouse.move(grip.x + 8, grip.y + grip.height / 2);
    await dock.mouse.down();
    await dock.mouse.move(grip.x + 8, grip.y + 30, { steps: 3 });
    await dock.mouse.move(grip.x + 8, target.y + target.height * 0.9, { steps: 10 });
    await dock.mouse.up();
    expect(await order(dock)).toEqual(['preset-ribbon', 'preset-glass', 'preset-classic', 'preset-neon']);
    await expect(undo(dock)).toHaveAttribute('title', /^Undo: Reorder/);
    await undo(dock).click();
    expect(await order(dock)).toEqual(IDS);
    await expect(undo(dock)).toBeDisabled();
});

test('changed elsewhere (the view\'s auto-hide): the step is skipped with a notice and nothing is clobbered', async ({ context }) => {
    const state = seed();
    state.panels[0].autoHide = 2;
    await context.addInitScript(([s, key]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, s); }, [JSON.stringify(state), STORAGE_KEY]);
    const view = await context.newPage();
    await view.setViewportSize({ width: 1280, height: 720 });
    await view.goto('/view.html');
    const dock = await dockOf(context);
    await card(dock, 'preset-classic').locator('.tally').click();
    await card(dock, 'preset-glass').locator('.tally').click();
    await expect.poll(() => liveIds(dock)).toEqual(['preset-classic', 'preset-glass']);
    await expect.poll(() => liveIds(dock), { timeout: 8000 }).toEqual(['preset-glass']); // the view took classic off after 2 s
    // undo goes back over glass first (fine), then classic: its display was changed by the view, so that step is skipped
    await undo(dock).click();
    await expect.poll(() => liveIds(dock)).toEqual([]);
    await undo(dock).click();
    await expect(dock.locator('.toast')).toHaveText('Changed elsewhere — skipped');
    expect(await liveIds(dock)).toEqual([]);
    await expect(undo(dock)).toBeDisabled();
});
