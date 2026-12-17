import type { Anchor } from '../../src/shared/design/Anchor';
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { PRESETS } from '../../src/shared/presets/PRESETS';
import { applyPreset } from '../../src/shared/presets/applyPreset';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { getPreset } from '../../src/shared/presets/getPreset';
import { normalizeDesign } from '../../src/shared/design/normalizeDesign';
import { normalizePanel } from '../../src/shared/model/normalizePanel';
import { reanchor } from '../../src/shared/design/reanchor';

test('there are nine presets with unique ids', () => {
    assert.equal(PRESETS.length, 9);
    assert.equal(new Set(PRESETS.map((p) => p.id)).size, 9);
    assert.deepEqual(PRESETS.map((p) => p.name), ['Classic', 'Classic outline', 'Ribbon', 'Glass', 'Neon loop', 'Ticker', 'Badge', 'Blob card', 'Texture']);
});

for (const preset of PRESETS) {
    test(`preset ${preset.id} normalises to itself`, () => {
        assert.deepEqual(normalizeDesign(preset.design), preset.design);
        const panel = normalizePanel({ id: 'x', design: preset.design, content: preset.sampleContent });
        assert.deepEqual(panel.design, preset.design);
        assert.deepEqual(normalizePanel(panel), panel);
    });
}

test('Neon keeps its sanitised SVG, Texture keeps its image', () => {
    assert.match(getPreset('neon').design.background.svg, /^<svg/);
    assert.match(getPreset('texture').design.background.image, /^data:image\/svg\+xml/);
});

test('applyPreset replaces the design but keeps content', () => {
    const p = defaultPanel('classic');
    p.content.title = 'Mine';
    applyPreset(p, 'ticker');
    assert.equal(p.design.layout.kind, 'ticker');
    assert.equal(p.content.title, 'Mine');
    assert.equal(p.content.label, 'LIVE');
    assert.ok(p.content.tickerItems.length > 0);
    assert.deepEqual(normalizePanel(p).design, p.design);
});

test('reanchor keeps the panel inside the frame when switching edges', () => {
    const L = { anchor: 'top-left' as Anchor, offsetX: 19, offsetY: 54 };
    assert.deepEqual(reanchor(L, 'bottom-left'), { anchor: 'bottom-left', offsetX: 19, offsetY: -54 });
    assert.deepEqual(reanchor(L, 'bottom-right'), { anchor: 'bottom-right', offsetX: -19, offsetY: -54 });
    assert.deepEqual(reanchor(L, 'center'), { anchor: 'center', offsetX: 0, offsetY: 0 });
    assert.deepEqual(reanchor(L, 'top-left'), L);
});
