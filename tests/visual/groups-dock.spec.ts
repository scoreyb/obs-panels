import { expect, test } from '@playwright/test';
import { open, settle, shot, STORAGE_KEY } from './helpers';

test.use({ viewport: { width: 420, height: 1000 } });

const stateOf = (page: import('@playwright/test').Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), STORAGE_KEY);

test('dock: add the News stack, duplicate a member, delete the ticker', async ({ page }) => {
    await open(page, '/config.html');
    await page.getByRole('button', { name: '+ From preset' }).click();
    await expect(page.getByRole('heading', { name: 'Groups' })).toBeAttached();
    await page.locator('.picker-item', { hasText: 'News stack' }).click();
    await settle(page, 400);

    // three hidden panels in member order, one group instance; cards show the group chip and what they hang from
    let state = await stateOf(page);
    expect(state.panels.map((p: { group: { memberId: string } }) => p.group.memberId)).toEqual(['ticker', 'name', 'tag']);
    expect(state.panels.every((p: { display: boolean }) => !p.display)).toBe(true);
    expect(new Set(state.panels.map((p: { group: { instanceId: string } }) => p.group.instanceId)).size).toBe(1);
    await expect(page.locator('.group-chip')).toHaveText(['News stack', 'News stack', 'News stack']);
    await expect(page.locator('.attach-note')).toHaveCount(2);
    await expect(page.locator('.attach-note').first()).toContainText('↑ attached to');
    await page.locator('.card').first().locator('.card-main').click(); // collapse the card that opened
    await settle(page, 200);
    await shot(page, 'dock-group-cards');

    // changing the look of the name box keeps it attached
    const nameCard = page.locator('.card').nth(1);
    await nameCard.locator('.card-main').click();
    await nameCard.getByRole('button', { name: 'Look: Glass' }).click();
    state = await stateOf(page);
    expect(state.panels[1].design.layout.attach).toMatchObject({ to: 'ticker', side: 'above', gap: 16 });
    expect(state.panels[1].design.presetId).toBe('glass');

    // duplicating the name box leaves the group where it is
    await nameCard.getByRole('button', { name: 'Duplicate' }).click();
    await expect.poll(async () => (await stateOf(page)).panels.length).toBe(4);
    state = await stateOf(page);
    const copy = state.panels[2];
    expect(copy.group).toBeUndefined();
    expect(copy.design.layout.attach).toBeUndefined();
    expect(copy.name).toContain('copy');
    expect(state.panels[1].group).toBeTruthy();

    // deleting the ticker (the target) keeps the name box where it was, no longer attached
    const tickerCard = page.locator('.card').first();
    await tickerCard.locator('.card-main').click();
    await tickerCard.getByRole('button', { name: 'Delete panel' }).click();
    await tickerCard.getByRole('button', { name: 'Delete panel' }).click(); // the first click arms it
    await expect.poll(async () => (await stateOf(page)).panels.length).toBe(3);
    state = await stateOf(page);
    const name = state.panels.find((p: { group?: { memberId: string } }) => p.group?.memberId === 'name');
    expect(name.design.layout.attach).toBeUndefined();
    expect(name.group).toBeTruthy();
    const tag = state.panels.find((p: { group?: { memberId: string } }) => p.group?.memberId === 'tag');
    expect(tag.design.layout.attach).toMatchObject({ to: 'name' });
});
