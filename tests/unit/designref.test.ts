import { test } from 'vitest';
import assert from 'node:assert/strict';
import { lookPressed } from '../../src/dock/model/lookPressed';
import { FRAME } from '../../src/shared/design/FRAME';
import { nearestAnchor } from '../../src/shared/design/nearestAnchor';
import { normalizeDesign } from '../../src/shared/design/normalizeDesign';
import { reanchorInPlace } from '../../src/shared/design/reanchorInPlace';
import { adoptDesign } from '../../src/shared/designref/adoptDesign';
import { inferDesignRef } from '../../src/shared/designref/inferDesignRef';
import { nameForCustomDesign } from '../../src/shared/designref/nameForCustomDesign';
import { normalizeDesignRef } from '../../src/shared/designref/normalizeDesignRef';
import { panelsUsing } from '../../src/shared/designref/panelsUsing';
import { saveCustomDesign } from '../../src/shared/designref/saveCustomDesign';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { normalizeLibraryEntry } from '../../src/shared/model/normalizeLibraryEntry';
import { normalizePanel } from '../../src/shared/model/normalizePanel';
import { normalizeState } from '../../src/shared/model/normalizeState';
import { panelFromDesign } from '../../src/shared/model/panelFromDesign';
import { applyPreset } from '../../src/shared/presets/applyPreset';
import { getPreset } from '../../src/shared/presets/getPreset';
import { readState } from '../../src/shared/sync/readState';

test('designRef: normalised to a known shape, unknown ids kept', () => {
    assert.deepEqual(normalizeDesignRef({ kind: 'preset', id: 'future-look', extra: 1 }), { kind: 'preset', id: 'future-look' });
    for (const bad of [null, 'x', { kind: 'nope', id: 'a' }, { kind: 'custom' }, { kind: 'custom', id: '' }, { kind: 'custom', id: 5 }]) assert.equal(normalizeDesignRef(bad), null);
});

test('migration: a panel that still equals its preset uses it; a diverged one or an unknown one does not', () => {
    const p = defaultPanel('glass');
    const raw = JSON.parse(JSON.stringify(p));
    delete raw.designRef;
    assert.deepEqual(normalizePanel(raw).designRef, { kind: 'preset', id: 'glass' });
    raw.design.shape.radius = 3; // diverged (presetId is reconciled by the editor, not here)
    assert.equal(normalizePanel(raw).designRef, null);
    raw.design.presetId = null;
    assert.equal(normalizePanel(raw).designRef, null);
});

test('migration: a panel equal to a saved design points at it (state level), else stays without', () => {
    const entry = normalizeLibraryEntry({ id: 'e1', name: 'Mine', design: { ...getPreset('classic').design, accent: '#123456' } });
    const own = JSON.parse(JSON.stringify(panelFromDesign({ design: entry.design, name: 'A' })));
    delete own.designRef;
    own.design.presetId = null;
    const other = JSON.parse(JSON.stringify(defaultPanel('ribbon')));
    other.design.accent = '#abcdef';
    delete other.designRef;
    const s = normalizeState({ panels: [{ ...own, id: 'a' }, { ...other, id: 'b' }], designs: [entry] });
    assert.deepEqual(s.panels[0].designRef, { kind: 'custom', id: 'e1' });
    assert.equal(s.panels[1].designRef, null);
    assert.deepEqual(inferDesignRef(entry.design, [entry]), { kind: 'custom', id: 'e1' });
    // an existing reference is kept as it is, even to a design that is not (yet) in the library
    assert.deepEqual(normalizeState({ panels: [{ ...own, id: 'a', designRef: { kind: 'custom', id: 'gone' } }] }).panels[0].designRef, { kind: 'custom', id: 'gone' });
});

test('forward compatibility: fields this build does not know on a designRef survive readState', () => {
    const p = JSON.parse(JSON.stringify(defaultPanel('classic')));
    p.designRef.version = 7;
    const s = readState({ panels: [p], designs: [] });
    assert.equal((s.panels[0].designRef as unknown as Record<string, unknown>).version, 7);
});

test('every way of applying a design sets the reference', () => {
    assert.deepEqual(defaultPanel('badge').designRef, { kind: 'preset', id: 'badge' });
    const p = defaultPanel('classic');
    applyPreset(p, 'ticker');
    assert.deepEqual(p.designRef, { kind: 'preset', id: 'ticker' });
    const entry = normalizeLibraryEntry({ id: 'e9', name: 'N', design: getPreset('glass').design });
    assert.deepEqual(panelFromDesign(entry).designRef, { kind: 'custom', id: 'e9' });
});

const fresh = () => {
    const state = normalizeState({ panels: [], designs: [] });
    const a = defaultPanel('classic'), b = defaultPanel('classic'), c = defaultPanel('glass');
    state.panels.push(a, b, c);
    return { state, a, b, c };
};

test('save flows: a new custom design is created; custom -> every panel that uses it; duplicate -> one panel', () => {
    const { state, a, b, c } = fresh();
    assert.equal(panelsUsing(state.panels, { kind: 'preset', id: 'classic' }).length, 2);
    const design = normalizeDesign({ ...getPreset('classic').design, accent: '#ff0000', params: [{ id: 'n', type: 'number', default: 1 }] });
    // preset -> custom: presets stay as they are, a library entry appears
    const made = saveCustomDesign(state, { name: 'Classic (custom)', design, sampleContent: null });
    assert.equal(made.updated, 0);
    assert.equal(state.designs.length, 1);
    assert.equal(getPreset('classic').design.accent === '#ff0000', false);
    // "this panel only"
    a.content.params = { n: 5, gone: 1 };
    adoptDesign(a, state.designs[0].design, { kind: 'custom', id: made.id });
    assert.equal(a.design.accent, '#ff0000');
    assert.equal(a.design.presetId, null);
    assert.deepEqual(a.content.params, { n: 5 });
    assert.deepEqual([b.designRef, c.designRef].map((r) => r?.id), ['classic', 'glass']);
    adoptDesign(b, state.designs[0].design, { kind: 'custom', id: made.id });
    assert.equal(panelsUsing(state.panels, { kind: 'custom', id: made.id }).length, 2);
    // editing the custom design updates entry and every user; content and values are kept, removed params pruned
    a.content.title = 'Keep me';
    const edited = normalizeDesign({ ...state.designs[0].design, accent: '#00ff00', params: [] });
    const saved = saveCustomDesign(state, { id: made.id, design: edited, sampleContent: null });
    assert.equal(saved.updated, 2);
    assert.equal(state.designs.length, 1);
    assert.equal(state.designs[0].name, 'Classic (custom)'); // name kept
    assert.deepEqual([a.design.accent, b.design.accent, c.design.accent], ['#00ff00', '#00ff00', getPreset('glass').design.accent]);
    assert.equal(a.content.title, 'Keep me');
    assert.deepEqual(a.content.params, {});
    // duplicate: a new entry, only the one panel switches
    const copy = saveCustomDesign(state, { name: 'Classic (custom) copy', design: edited, sampleContent: null });
    adoptDesign(a, state.designs.find((d) => d.id === copy.id)!.design, { kind: 'custom', id: copy.id });
    assert.equal(state.designs.length, 2);
    assert.equal(panelsUsing(state.panels, { kind: 'custom', id: copy.id }).length, 1);
    assert.equal(panelsUsing(state.panels, { kind: 'custom', id: made.id }).length, 1);
});

test('names of new custom designs', () => {
    assert.equal(nameForCustomDesign('Classic', 'Classic'), 'Classic (custom)');
    assert.equal(nameForCustomDesign('  My look ', 'Classic'), 'My look');
    assert.equal(nameForCustomDesign('', 'Glass'), 'Glass (custom)');
    assert.equal(nameForCustomDesign('Classic', null), 'Classic');
});

test('dock look highlight follows the design reference', () => {
    const p = defaultPanel('classic');
    assert.ok(lookPressed(p, 'preset', 'classic'));
    assert.ok(!lookPressed(p, 'custom', 'classic'));
    p.designRef = { kind: 'custom', id: 'e1' };
    assert.ok(lookPressed(p, 'custom', 'e1'));
    assert.ok(!lookPressed(p, 'custom', 'e2'));
    assert.ok(!lookPressed(p, 'preset', 'classic'));
    p.designRef = null;
    assert.ok(lookPressed(p, 'preset', 'classic')); // no reference: falls back to the preset id
});

test('nearest anchor by thirds of the frame', () => {
    assert.equal(nearestAnchor(100, 100), 'top-left');
    assert.equal(nearestAnchor(960, 100), 'top-center');
    assert.equal(nearestAnchor(1800, 90), 'top-right');
    assert.equal(nearestAnchor(100, 540), 'middle-left');
    assert.equal(nearestAnchor(960, 540), 'center');
    assert.equal(nearestAnchor(1700, 1000), 'bottom-right');
    assert.equal(nearestAnchor(960, 1079), 'bottom-center');
});

test('re-anchoring keeps the panel where it is, with small offsets near the new corner', () => {
    const w = 600, h = 200;
    const pos = (l: { anchor: string; offsetX: number; offsetY: number; safeMargin: number }) => {
        const sx = (FRAME.width * l.safeMargin) / 100, sy = (FRAME.height * l.safeMargin) / 100;
        const col = ['left', 'center', 'right'].findIndex((c) => l.anchor.endsWith(c)), row = ['top', 'middle', 'bottom'].findIndex((r) => l.anchor.startsWith(r) || (r === 'middle' && l.anchor === 'center'));
        const x0 = col === 0 ? sx : col === 1 ? sx + (FRAME.width - 2 * sx - w) / 2 : FRAME.width - sx - w;
        const y0 = row === 0 ? sy : row === 1 ? sy + (FRAME.height - 2 * sy - h) / 2 : FRAME.height - sy - h;
        return { x: x0 + l.offsetX, y: y0 + l.offsetY };
    };
    const layout = { anchor: 'bottom-left' as const, offsetX: 1100, offsetY: -830, safeMargin: 5 };
    const at = pos(layout);
    const box = { ...at, w, h };
    const a = nearestAnchor(box.x + w / 2, box.y + h / 2);
    assert.equal(a, 'top-right');
    const moved = reanchorInPlace(layout, a, box);
    assert.deepEqual(pos(moved), at);
    assert.ok(Math.abs(moved.offsetX) < 200 && Math.abs(moved.offsetY) < 200, JSON.stringify(moved));
    for (const anchor of ['top-left', 'center', 'bottom-right', 'middle-left'] as const) {
        const m = reanchorInPlace(layout, anchor, box);
        assert.ok(Math.abs(pos(m).x - at.x) < 0.01 && Math.abs(pos(m).y - at.y) < 0.01, anchor);
    }
});
