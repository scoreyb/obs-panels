import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import FitMarker from '../../src/editor/stage/FitMarker.vue';
import { changedContentKeys } from '../../src/editor/model/changedContentKeys';
import { clampStep } from '../../src/editor/model/clampStep';
import { committedValue } from '../../src/editor/model/committedValue';
import { copyContentKeys } from '../../src/editor/model/copyContentKeys';
import { getPath } from '../../src/editor/model/getPath';
import { holdMultiplier } from '../../src/editor/model/holdMultiplier';
import { layerRows } from '../../src/editor/model/layerRows';
import { nextSelection } from '../../src/editor/model/nextSelection';
import { normalizeHex } from '../../src/editor/model/normalizeHex';
import { optionLines } from '../../src/editor/model/optionLines';
import { parseOptions } from '../../src/editor/model/parseOptions';
import { renameTokenInContent } from '../../src/editor/model/renameTokenInContent';
import { sameLook as sameDesign } from '../../src/shared/designref/sameLook';
import { setPath } from '../../src/editor/model/setPath';
import { steppedValue } from '../../src/editor/model/steppedValue';
import { stressContent } from '../../src/editor/model/stressContent';
import { tabForTarget } from '../../src/editor/model/tabForTarget';
import { textKeysFor } from '../../src/editor/model/textKeysFor';
import { timelineRows } from '../../src/editor/model/timelineRows';
import { toFieldId } from '../../src/editor/model/toFieldId';
import { toolValueTokens } from '../../src/editor/model/toolValueTokens';
import { typedValue } from '../../src/editor/model/typedValue';
import { normalizeContent } from '../../src/shared/model/normalizeContent';
import { getPreset } from '../../src/shared/presets/getPreset';
import { getTool } from '../../src/tools/getTool';

const classic = () => structuredClone(getPreset('classic').design);

// ---- steppers ----
test('stepper values are rounded and clamped', () => {
    assert.equal(clampStep(5.6, 0, 40), 6);
    assert.equal(clampStep(-3, 0, 40), 0);
    assert.equal(clampStep(99, 0, 40), 40);
});

test('a held stepper button speeds up: x1, then x2 after 8 repeats, x5 after 20', () => {
    assert.deepEqual([0, 1, 8, 9, 20, 21, 50].map(holdMultiplier), [1, 1, 1, 2, 2, 5, 5]);
    assert.equal(steppedValue(10, 1, 2, 1, 0, 100), 12);
    assert.equal(steppedValue(10, 1, 2, 9, 0, 100), 14);
    assert.equal(steppedValue(10, -1, 2, 25, 0, 100), 0, 'clamped at the minimum');
    assert.equal(steppedValue(95, 1, 2, 25, 0, 100), 100, 'clamped at the maximum');
});

test('typing in a stepper only applies complete numbers in range; leaving the box clamps', () => {
    assert.equal(typedValue('12', 0, 40), 12);
    assert.equal(typedValue('', 0, 40), null);
    assert.equal(typedValue('-', 0, 40), null);
    assert.equal(typedValue('99', 0, 40), null, 'out of range is not applied while typing');
    assert.equal(committedValue('99', 5, 0, 40), 40);
    assert.equal(committedValue('abc', 5, 0, 40), 5, 'not a number keeps the current value');
    assert.equal(committedValue('', 5, 0, 40), 0);
});

// ---- toolbar targets ----
test('clicking a layer selects it, clicking the selected one deselects', () => {
    assert.equal(nextSelection(null, 'title'), 'title');
    assert.equal(nextSelection('title', 'title'), null);
    assert.equal(nextSelection('title', 'subtitle'), 'subtitle');
    assert.equal(nextSelection('panel', 'panel'), null);
});

test('the toolbar target decides the inspector tab and the type keys', () => {
    assert.equal(tabForTarget('panel'), 'style');
    assert.equal(tabForTarget('title'), 'text');
    assert.equal(tabForTarget('subtitle'), 'text');
    assert.equal(textKeysFor('title').size, 'titleSize');
    assert.equal(textKeysFor('subtitle').size, 'subtitleSize');
    assert.equal(textKeysFor('subtitle').max, 200);
    assert.equal(textKeysFor('panel').font, 'titleFont');
});

// ---- field ids and tokens ----
test('renaming a field rewrites its tokens in the sample text, formats and tool values included', () => {
    const c = normalizeContent({ title: 'In {minutes} / {minutes|mm:ss}', subtitle: '{{minutes}} and {minutes.x}', body: '{other}' });
    renameTokenInContent(c, 'minutes', 'mins');
    assert.equal(c.title, 'In {mins} / {mins|mm:ss}');
    assert.equal(c.subtitle, '{{minutes}} and {mins.x}', 'a literal brace is left alone');
    assert.equal(c.body, '{other}');
});

test('typed names become valid ids', () => {
    assert.equal(toFieldId('  My Field! '), 'my_field_');
    assert.equal(toFieldId('1abc'), 'abc');
    assert.equal(toFieldId('x'.repeat(50)).length, 32);
    assert.equal(toFieldId('123'), '');
});

test('choice options round-trip through their textarea', () => {
    const options = parseOptions('one\n\ntwo | Second\nthree |');
    assert.deepEqual(options, [{ value: 'one', label: 'one' }, { value: 'two', label: 'Second' }, { value: 'three', label: 'three' }]);
    assert.equal(optionLines(options), 'one\ntwo | Second\nthree');
});

test('a tool lists the tokens it publishes', () => {
    assert.deepEqual(toolValueTokens('cd', getTool('countdown')!).slice(0, 1), ['{cd.remaining|mm:ss}']);
});

// ---- pushing only what the editor changed ----
test('only the content the editor changed goes back to the panel', () => {
    const before = normalizeContent({ title: 'A', subtitle: 'B', params: { a: 1, b: 2 } });
    const after = normalizeContent({ title: 'A2', subtitle: 'B', params: { a: 1, c: 3 } });
    assert.deepEqual(changedContentKeys(before, after).sort(), ['param:b', 'param:c', 'title']);
    const panel = normalizeContent({ title: 'old', subtitle: 'edited in the dock', params: { a: 9, b: 2 } });
    copyContentKeys(panel, after, changedContentKeys(before, after));
    assert.equal(panel.title, 'A2');
    assert.equal(panel.subtitle, 'edited in the dock');
    assert.deepEqual(panel.params, { a: 9, c: 3 });
});

// ---- small helpers ----
test('paths into the design are read and written by dotted name', () => {
    const d = classic();
    setPath(d, 'shape.border.width', 9);
    assert.equal(getPath(d, 'shape.border.width'), 9);
    assert.equal(d.shape.border.width, 9);
});

test('colours are widened to #rrggbb or rejected', () => {
    assert.equal(normalizeHex('#ABC'), '#aabbcc');
    assert.equal(normalizeHex('#112233'), '#112233');
    assert.equal(normalizeHex('red'), null);
});

test('two designs are the same look whatever preset they started from', () => {
    const a = classic();
    const b = { ...classic(), presetId: null };
    assert.ok(sameDesign(a, b));
    b.accent = '#000001';
    assert.ok(!sameDesign(a, b));
});

test('the stress text is long and leaves the draft alone', () => {
    const c = normalizeContent({ title: 'Hi' });
    const s = stressContent(c);
    assert.ok(s.title.length > 40 && s.body.split('\n').length === 6 && s.label === 'LIVE');
    assert.equal(c.title, 'Hi');
});

test('the rail lists only the layers the draft has', () => {
    const d = classic();
    const keys = (c: object) => layerRows(d, normalizeContent(c)).map((l) => l.key);
    assert.deepEqual(keys({ title: 'T' }), ['title', 'accent', 'background']);
    assert.deepEqual(keys({ title: 'T', subtitle: 'S', logo: 'data:image/png;base64,AAAA' }), ['title', 'lines', 'accent', 'background', 'logo']);
    d.layout.kind = 'ticker';
    assert.ok(keys({}).includes('ticker'));
});

test('the timeline is derived from the design: stagger per layer, hold from auto-hide', () => {
    const d = classic();
    d.animation.duration = 500;
    d.animation.stagger = 100;
    d.animation.in = 'slide';
    const c = normalizeContent({ title: 'T', subtitle: 'S' });
    const t = timelineRows(d, c, 0);
    assert.deepEqual(t.rows.map((r) => r.label), ['background', 'title', 'subtitle']);
    assert.equal(t.inMs, 500);
    const total = 500 + 100 * 2 + 8000 + 500;
    assert.ok(Math.abs(t.rows[1].bars[0].left - (100 / total) * 100) < 1e-9);

    d.animation.in = 'none';
    assert.equal(timelineRows(d, c, 0).inMs, 0);
});

// ---- text in templates ----
test('the fit marker words come from its template', async () => {
    const render = async (fit: object | null) => (await renderToString(createSSRApp({ render: () => h(FitMarker, { fit: fit as never }) }))).replace(/<!--.*?-->/g, '').replace(/&#39;/g, "'");
    const base = { overflow: true, cut: false, state: 'shrunk', scale: 0.8, mode: 'shrink', requested: 'auto' };
    assert.match(await render({ ...base }), /Text shrunk to 80% to fit/);
    assert.match(await render({ ...base, grewToMax: true }), /Text grew to max, shrunk to 80% to fit/);
    assert.match(await render({ ...base, state: 'scrolling', scale: 1 }), /Scrolling to fit/);
    assert.match(await render({ ...base, cut: true, state: 'clipped', grewToMax: true }), /Text doesn't fit — grew to max, cut off/);
    const none = await render({ ...base, overflow: false });
    assert.match(none, /hidden/);
    assert.doesNotMatch(none, /shrunk/);
});
