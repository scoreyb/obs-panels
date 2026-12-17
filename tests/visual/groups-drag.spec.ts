import { expect, test } from '@playwright/test';
import { fixture, open, settle, STORAGE_KEY } from './helpers';

test.use({ viewport: { width: 1440, height: 950 } });

// Dragging a panel so that its bottom edge meets a ghost's top edge attaches it; saving puts both panels in a new saved group.
test('drag against a ghost attaches; Save design makes a group of both dock panels', async ({ page }) => {
    await open(page, '/editor.html?panel=pclassic&ghosts=1', { state: fixture('dock') });
    await page.locator('.ghost-toggle', { hasText: 'Ticker' }).click();
    await settle(page, 400);
    const stage = await page.locator('.estage').boundingBox();
    const ghost = await page.locator('.estage .ghost .panel').boundingBox();
    const panel = await page.locator('.estage > .slot:not(.ghost) .panel').boundingBox();
    expect(stage && ghost && panel).toBeTruthy();
    // move so that the panel's bottom is 3 px above the ghost's top and its left edge 2 px right of the ghost's left
    const dx = ghost!.x - panel!.x + 2;
    const dy = ghost!.y - 3 - (panel!.y + panel!.height);
    const sx = panel!.x + 40;
    const sy = panel!.y + 20;
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move(sx + dx / 2, sy + dy / 2, { steps: 4 });
    await page.mouse.move(sx + dx, sy + dy, { steps: 4 });
    await expect(page.locator('.snap-ghost').first()).toBeVisible();
    await page.mouse.up();
    await settle(page, 400);
    await expect(page.locator('.readout')).toContainText('attached · gap 0');
    await page.locator('#tab-layout').click();
    await expect(page.locator('.attach-section select')).toHaveValue(/panel:pticker/);
    await expect(page.getByRole('button', { name: 'Above', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Start', exact: true })).toHaveAttribute('aria-pressed', 'true');

    // the gap can be typed
    await page.getByLabel('Gap (px)').fill('24');
    await expect(page.locator('.readout')).toContainText('attached · gap 24');

    // the gap shows on the stage between the two panels; dragging it changes the gap, clicking it opens the Layout tab
    const pill = page.locator('.gap-pill');
    await expect(pill).toHaveText('Gap 24 px');
    const pb = (await pill.boundingBox())!;
    await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2);
    await page.mouse.down();
    await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2 - 30, { steps: 5 });
    await page.mouse.up();
    await expect(pill).not.toHaveText('Gap 24 px');
    await page.getByLabel('Gap (px)').fill('24');
    await page.locator('#tab-style').click();
    await pill.click();
    await expect(page.locator('#tab-layout')).toHaveAttribute('aria-selected', 'true');

    await page.keyboard.press('Control+s');
    await settle(page, 400);
    const state = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);
    const a = state.panels.find((p: { id: string }) => p.id === 'pclassic');
    const b = state.panels.find((p: { id: string }) => p.id === 'pticker');
    expect(state.groups).toHaveLength(1);
    expect(a.group.instanceId).toBe(b.group.instanceId);
    expect(a.group.groupRef).toEqual({ kind: 'custom', id: state.groups[0].id });
    expect(a.design.layout.attach).toEqual({ to: b.group.memberId, side: 'above', align: 'start', gap: 24 });

    // Detach keeps the position and removes the attachment
    await page.getByRole('button', { name: 'Detach' }).click();
    await expect(page.locator('.readout')).toContainText('X ');
    await expect(page.locator('.readout')).not.toContainText('attached');
});

test('Shift-drag stays free: no attachment even against a ghost', async ({ page }) => {
    await open(page, '/editor.html?panel=pclassic&ghosts=1', { state: fixture('dock') });
    await page.locator('.ghost-toggle', { hasText: 'Ticker' }).click();
    await settle(page, 400);
    const ghost = await page.locator('.estage .ghost .panel').boundingBox();
    const panel = await page.locator('.estage > .slot:not(.ghost) .panel').boundingBox();
    const dx = ghost!.x - panel!.x;
    const dy = ghost!.y - (panel!.y + panel!.height);
    await page.mouse.move(panel!.x + 40, panel!.y + 20);
    await page.keyboard.down('Shift');
    await page.mouse.down();
    await page.mouse.move(panel!.x + 40 + dx, panel!.y + 20 + dy, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.up('Shift');
    await settle(page, 400);
    await expect(page.locator('.readout')).not.toContainText('attached');
});
