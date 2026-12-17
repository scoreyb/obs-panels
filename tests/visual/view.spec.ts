import { test } from '@playwright/test';
import { BACKDROP, fixture, open, settle, shot } from './helpers';

test.use({ viewport: { width: 1920, height: 1080 } });

const PRESET_IDS = ['classic', 'classic-outline', 'ribbon', 'glass', 'neon', 'ticker', 'badge', 'blob', 'texture'];

for (const id of PRESET_IDS) {
    test(`view preset ${id}`, async ({ page }) => {
        const state = fixture('presets');
        for (const p of state.panels) if (p.id === 'preset-' + id) { p.display = true; p.shownAt = Date.parse('2026-03-14T11:59:00Z'); }
        await open(page, '/view.html', { state, backdrop: BACKDROP });
        await shot(page, `view-preset-${id}`);
    });
}

for (const name of ['fullframe', 'overflow-shrink', 'overflow-clip', 'overflow-scroll', 'countdown']) {
    test(`view ${name}`, async ({ page }) => {
        await open(page, '/view.html', { state: fixture(`view-${name}`), backdrop: BACKDROP });
        await settle(page, 600);
        await shot(page, `view-${name}`);
    });
}

test('view all presets live together', async ({ page }) => {
    const state = fixture('presets');
    for (const p of state.panels) { p.display = true; p.shownAt = Date.parse('2026-03-14T11:59:00Z'); }
    await open(page, '/view.html', { state, backdrop: BACKDROP });
    await shot(page, 'view-all-live');
});

// the frame fills the browser source at any aspect ratio, so anchors follow the real window edges
for (const [name, width, height] of [['tall', 1100, 950], ['ultrawide', 2560, 800]] as const) {
    test(`view ${name} window`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await open(page, '/view.html', { state: fixture('view-sizes'), backdrop: BACKDROP });
        await settle(page, 600);
        await shot(page, `view-size-${name}`);
    });
}
