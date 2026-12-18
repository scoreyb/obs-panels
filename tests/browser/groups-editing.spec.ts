import { expect, test } from '@playwright/test';
import { fixture, open, settle, STORAGE_KEY } from './helpers';

test.use({ viewport: { width: 1440, height: 950 } });
const stateOf = (page: import('@playwright/test').Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);

// The whole workflow in the editor: a new group with two members that share a slot, saved, added to the dock, mutually exclusive on air.
test('create a group from scratch, give both members the slot "name", save, add it in the dock', async ({ page }) => {
    await open(page, '/editor.html');
    await expect(page.getByText('GROUPS', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: '+ New group' }).click();
    await page.waitForURL(/group=new/);
    await expect(page.locator('.member-chip')).toHaveCount(1);
    await page.getByRole('button', { name: '+ Add member' }).click();
    await page.getByRole('menuitem', { name: 'Blank Classic' }).click();
    await expect(page.locator('.member-chip')).toHaveCount(2);
    await page.getByLabel('Group name').fill('Name pair');
    await page.locator('#tab-group').click();
    const slots = page.locator('.group-member input[placeholder="none"]');
    await expect(slots).toHaveCount(2);
    await slots.nth(0).fill('name');
    await slots.nth(1).fill('name');
    await expect(page.locator('.slot-badge')).toHaveText(['name', 'name']);
    await page.keyboard.press('Control+s');
    await settle(page, 400);
    let state = await stateOf(page);
    expect(state.groups).toHaveLength(1);
    expect(state.groups[0].name).toBe('Name pair');
    expect(state.groups[0].members.map((m: { slot: string }) => m.slot)).toEqual(['name', 'name']);

    // the dock offers it in "+ From preset"; Live on one takes the other off air
    await page.goto('/config.html');
    await page.getByRole('button', { name: '+ From preset' }).click();
    await page.locator('.picker-item', { hasText: 'Name pair' }).click();
    await settle(page, 400);
    await page.locator('.tally').nth(0).click();
    await page.locator('.tally').nth(1).click();
    await settle(page, 300);
    state = await stateOf(page);
    expect(state.panels.map((p: { display: boolean }) => p.display)).toEqual([false, true]);
});

// A built-in group is never changed: Save makes a custom copy and asks which dock instances should use it.
test('edit a preset group from the dock: Save makes a custom group and asks; removing a member lets its panel leave the group', async ({ page }) => {
    await open(page, '/config.html');
    await page.getByRole('button', { name: '+ From preset' }).click();
    await page.locator('.picker-item', { hasText: 'Lower thirds pair' }).click();
    await settle(page, 400);
    await page.getByRole('link', { name: 'Edit design' }).first().click();
    await page.waitForURL(/editor\.html\?group=preset:lower-thirds-pair&panel=/);
    await expect(page.locator('.member-chip').first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.member-chip')).toHaveCount(2);
    // remove Host through its menu (two clicks to confirm)
    await page.getByRole('button', { name: 'Menu of Host' }).click();
    await page.getByRole('button', { name: 'Remove Host' }).click();
    await page.getByRole('button', { name: 'Remove Host' }).click();
    await expect(page.locator('.member-chip')).toHaveCount(1);
    await page.keyboard.press('Control+s');
    await expect(page.getByRole('heading', { name: 'Use the new group' })).toBeVisible();
    await page.getByRole('button', { name: 'These panels only' }).click();
    await settle(page, 400);
    const state = await stateOf(page);
    expect(state.groups.map((g: { name: string }) => g.name)).toEqual(['Lower thirds pair (custom)']);
    expect(state.groups[0].members).toHaveLength(1);
    const inGroup = state.panels.filter((p: { group?: unknown }) => p.group);
    expect(inGroup).toHaveLength(1);
    expect(inGroup[0].group.groupRef.kind).toBe('custom');
    expect(state.panels).toHaveLength(2); // Host stays in the dock as a plain panel
});

// Switching to a group keeps what you were doing: the draft comes along, and a group with unsaved changes asks before it is replaced.
test('Make group carries the unsaved design; New group from a changed group asks first', async ({ page }) => {
    await open(page, '/editor.html');
    await page.getByRole('button', { name: /Neon loop/ }).click();
    await page.getByLabel('Design name').fill('Mine');
    await page.getByRole('button', { name: 'Make group' }).click();
    await page.waitForURL(/group=new/);
    await expect(page.locator('.member-chip')).toHaveText(['Mine']);
    await page.keyboard.press('Control+s');
    await settle(page, 400);
    const state = await stateOf(page);
    expect(state.groups[0].members[0].design.background.type).toBe('animated-svg'); // the Neon loop look came along

    // a changed group is not thrown away silently
    await page.locator('#tab-group').click();
    await page.getByLabel('Slot of Mine').fill('x');
    await page.getByRole('button', { name: '+ New group' }).click();
    await expect(page.getByRole('heading', { name: 'Unsaved group changes' })).toBeVisible();
    await page.getByRole('button', { name: 'Keep editing' }).click();
    await expect(page.getByLabel('Slot of Mine')).toHaveValue('x');
    await page.getByRole('button', { name: '+ New group' }).click();
    await page.getByRole('button', { name: 'Discard the changes and go on' }).click();
    await page.waitForURL(/group=new/);
    await expect(page.locator('.member-chip')).toHaveCount(1);
});

test('group mode: other members are always ghosts, clicking one edits it, switching does not animate', async ({ page }) => {
    await open(page, '/editor.html?group=gnews', { state: fixture('editor-group') });
    await expect(page.locator('.ghost-toggle')).toHaveCount(0);
    await expect(page.locator('.estage .ghost')).toHaveCount(2);
    await expect(page.locator('.member-chip[aria-pressed="true"]')).toContainText('Ticker');
    await page.locator('.estage .ghost[data-ghost="name"] .panel').click();
    await expect(page.locator('.member-chip[aria-pressed="true"]')).toContainText('Name');
    // (the page's clock is paused: advance it so a pending replay would have started)
    const animating = async () => {
        await page.clock.runFor(100);
        return animatingNow();
    };
    const animatingNow = () => page.evaluate(() => [...document.querySelectorAll('.estage > .slot:not(.ghost) .panel')].reduce((n, el) => n + el.getAnimations().length, 0));
    expect(await animating()).toBe(0);
    await page.locator('.member-chip', { hasText: 'Tag' }).click();
    expect(await animating()).toBe(0);
    // Preview in still plays
    await page.getByRole('button', { name: '▶ Preview in' }).click();
    expect(await animating()).toBeGreaterThan(0);
});

test('group mode: picking a look in START FROM opens it as a plain design (asking when the group has changes)', async ({ page }) => {
    await open(page, '/editor.html?group=preset:news-stack');
    await page.locator('.rail-item', { hasText: 'Glass' }).click();
    await page.waitForURL(/editor\.html\?preset=glass/);
    await expect(page.locator('.member-chip')).toHaveCount(0);
    await expect(page.getByLabel('Design name')).toHaveValue('Glass');

    await open(page, '/editor.html?group=preset:news-stack');
    await page.locator('#tab-group').click();
    await page.getByLabel('Slot of Ticker').fill('y');
    await page.locator('.rail-item', { hasText: 'Glass' }).click();
    await expect(page.getByRole('heading', { name: 'Unsaved group changes' })).toBeVisible();
    await expect(page).toHaveURL(/group=preset:news-stack/);
});
