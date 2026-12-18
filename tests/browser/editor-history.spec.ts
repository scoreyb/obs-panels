import { expect, test } from '@playwright/test';
import { fixture, open, settle } from './helpers';

test.use({ viewport: { width: 1440, height: 950 } });

const undo = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Undo', exact: true });
const redo = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Redo', exact: true });
const fill = (page: import('@playwright/test').Page) => page.locator('#tabpanel-style input[type="color"]').first();

test('undo and redo buttons: disabled when empty, named after the change', async ({ page }) => {
    await open(page, '/editor.html', { state: fixture('dock') });
    await expect(undo(page)).toBeDisabled();
    await expect(redo(page)).toBeDisabled();
    const before = await fill(page).inputValue();
    await fill(page).fill('#12ab34');
    await expect(undo(page)).toBeEnabled();
    await expect(undo(page)).toHaveAttribute('title', 'Undo: Fill colour');
    await undo(page).click();
    await expect(fill(page)).toHaveValue(before);
    await expect(undo(page)).toBeDisabled();
    await expect(redo(page)).toHaveAttribute('title', 'Redo: Fill colour');
    await redo(page).click();
    await expect(fill(page)).toHaveValue('#12ab34');
    await expect(redo(page)).toBeDisabled();
});

test('keyboard: Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y; a text box keeps its own undo', async ({ page }) => {
    await open(page, '/editor.html', { state: fixture('dock') });
    const gradient = page.getByRole('button', { name: 'Gradient', exact: true });
    await gradient.click();
    await expect(gradient).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Control+z');
    await expect(gradient).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Control+Shift+z');
    await expect(gradient).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+y');
    await expect(gradient).toHaveAttribute('aria-pressed', 'true');

    // in a text box Ctrl+Z is the browser's: the editor's history does not move
    const title = await undo(page).getAttribute('title');
    const name = page.getByLabel('Design name');
    await name.click();
    await name.press('End');
    await page.keyboard.type('X');
    const typed = await name.inputValue();
    await page.keyboard.press('Control+z');
    expect(await name.inputValue()).not.toBe(typed);
    await expect(undo(page)).toHaveAttribute('title', 'Undo: Rename design');
    expect(title).toBe('Undo: Background type');
});

test('a stage drag is one step', async ({ page }) => {
    await open(page, '/editor.html', { state: fixture('dock') });
    const readout = page.locator('.readout');
    const start = await readout.textContent();
    const box = (await page.locator('.estage .panel').first().boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 - 40, { steps: 6 });
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 - 80, { steps: 6 });
    await page.mouse.up();
    await expect(readout).not.toHaveText(start!);
    await expect(undo(page)).toHaveAttribute('title', /Undo: (Move|Attach)/);
    await undo(page).click();
    await expect(readout).toHaveText(start!);
    await expect(undo(page)).toBeDisabled();
});

test('arrow nudges within a second are one step, after a pause another', async ({ page }) => {
    await open(page, '/editor.html', { state: fixture('dock') });
    const readout = page.locator('.readout');
    await settle(page, 400);
    await page.locator('.estage .panel').first().click();
    const start = await readout.textContent();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    const three = await readout.textContent();
    expect(three).not.toBe(start);
    await page.clock.runFor(1500);
    await page.keyboard.press('ArrowRight');
    await expect(undo(page)).toHaveAttribute('title', 'Undo: Nudge');
    await undo(page).click(); // the later nudge
    await expect(readout).toHaveText(three!);
    await undo(page).click(); // the three together
    await expect(readout).toHaveText(start!);
    await expect(undo(page)).toBeDisabled();
});

test('group mode: undoing a change made to another member opens that member; switching is not a step', async ({ page }) => {
    await open(page, '/editor.html?group=gnews', { state: fixture('editor-group') });
    await expect(undo(page)).toBeDisabled();
    await page.locator('.member-chip', { hasText: 'Tag' }).click();
    await expect(undo(page)).toBeDisabled(); // switching member is not a change
    const was = await fill(page).inputValue();
    await fill(page).fill('#00ff00');
    await page.locator('.member-chip', { hasText: 'Ticker' }).click();
    await expect(page.locator('.member-chip[aria-pressed="true"]')).toContainText('Ticker');
    await undo(page).click();
    await expect(page.locator('.member-chip[aria-pressed="true"]')).toContainText('Tag');
    await expect(fill(page)).toHaveValue(was);
    await redo(page).click();
    await expect(fill(page)).toHaveValue('#00ff00');

    // member changes: add, rename, remove
    await page.getByRole('button', { name: '+ Add member' }).click();
    await page.getByRole('menuitem', { name: 'Blank Classic' }).click();
    await expect(page.locator('.member-chip')).toHaveCount(4);
    await expect(undo(page)).toHaveAttribute('title', 'Undo: Add member');
    await undo(page).click();
    await expect(page.locator('.member-chip')).toHaveCount(3);
    await expect(page.locator('.member-chip[aria-pressed="true"]')).toContainText('Tag');
});

test('the header still fits at 1440 in plain and group mode', async ({ page }) => {
    for (const url of ['/editor.html', '/editor.html?group=gnews']) {
        await open(page, url, { state: fixture('editor-group') });
        const h = await page.locator('.ehead').boundingBox();
        expect(h!.height).toBeLessThan(70);
        const save = await page.getByRole('button', { name: 'Save design' }).boundingBox();
        expect(save!.x + save!.width).toBeLessThanOrEqual(1440);
    }
});
