import { test } from 'vitest';
import assert from 'node:assert/strict';
import { PRESETS } from '../../src/shared/presets/PRESETS';
import { cueAfter } from '../../src/shared/cue/cueAfter';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { exportDesignFile } from '../../src/shared/designfile/exportDesignFile';
import { exportJson } from '../../src/shared/model/exportJson';
import { getPreset } from '../../src/shared/presets/getPreset';
import { libraryEntryFromFile } from '../../src/shared/designfile/libraryEntryFromFile';
import { nextCueIndex } from '../../src/shared/cue/nextCueIndex';
import { normalizeDesign } from '../../src/shared/design/normalizeDesign';
import { normalizeLibraryEntry } from '../../src/shared/model/normalizeLibraryEntry';
import { normalizeState } from '../../src/shared/model/normalizeState';
import { panelFromDesign } from '../../src/shared/model/panelFromDesign';
import { parseDesignFile } from '../../src/shared/designfile/parseDesignFile';
import { parseImportAll } from '../../src/shared/model/parseImportAll';
import { reconcilePresetId } from '../../src/shared/presets/reconcilePresetId';

test('library entries are normalised and deduplicated in state', () => {
    const s = normalizeState({ designs: [{ id: 'a', name: '  Mine ', design: { layout: { anchor: 'bogus' }, presetId: 'ribbon' }, createdAt: 5 }, { id: 'a', name: 'dup' }, { name: '' }, 'junk'] });
    assert.equal(s.designs.length, 3);
    assert.equal(s.designs[0].name, 'Mine');
    assert.equal(s.designs[0].design.presetId, null);
    assert.equal(s.designs[0].design.layout.anchor, 'bottom-left');
    assert.equal(s.designs[0].createdAt, 5);
    assert.equal(s.designs[1].name, 'Untitled design');
    assert.deepEqual(normalizeState({ panels: [] }).designs, []);
    assert.deepEqual(normalizeState(s), s);
});

test('library survives export and import with fresh ids', () => {
    const entry = normalizeLibraryEntry({ id: 'd1', name: 'Look', design: getPreset('glass').design });
    const state = { rev: 1, cue: 0, panels: [defaultPanel()], designs: [entry] };
    const back = parseImportAll(exportJson(state));
    assert.equal(back.panels.length, 1);
    assert.equal(back.designs.length, 1);
    assert.notEqual(back.designs[0].id, 'd1');
    assert.deepEqual(back.designs[0].design, entry.design);
    assert.throws(() => parseImportAll('{"x":1}'));
});

test('panelFromDesign makes a custom panel named after the design', () => {
    const p = panelFromDesign(normalizeLibraryEntry({ name: 'Look', design: getPreset('ticker').design }));
    assert.equal(p.name, 'Look');
    assert.equal(p.design.layout.kind, 'ticker');
    assert.equal(p.design.presetId, null);
    assert.ok(p.content.tickerItems.length > 0);
});

test('design file round trip', () => {
    const preset = getPreset('neon');
    const json = exportDesignFile({ name: 'Neon mine', design: preset.design, sampleContent: preset.sampleContent });
    assert.equal(JSON.parse(json).format, 'obs-panels/design');
    const parsed = parseDesignFile(json);
    assert.equal(parsed.name, 'Neon mine');
    assert.deepEqual(parsed.design, { ...preset.design, presetId: null });
    assert.equal(parsed.sampleContent.title, 'STARTING SOON');
    const entry = libraryEntryFromFile(parsed);
    assert.deepEqual(entry.design, parsed.design);
});

test('design files with the wrong format are rejected', () => {
    assert.throws(() => parseDesignFile('nope'), /valid JSON/);
    assert.throws(() => parseDesignFile('{"format":"other","version":3,"design":{}}'), /design file/);
    assert.throws(() => parseDesignFile('{"format":"obs-panels/design","version":9,"design":{}}'), /newer/);
    assert.throws(() => parseDesignFile('{"format":"obs-panels/design","version":3}'), /no design/);
});

test('design files are sanitised on import', () => {
    const evil = JSON.stringify({ format: 'obs-panels/design', version: 3, name: 'x', design: { background: { type: 'svg', svg: '<svg><script>alert(1)</script><rect onclick="x()"/></svg>', image: 'javascript:alert(1)' } }, sampleContent: { logo: 'javascript:1' } });
    const parsed = parseDesignFile(evil);
    assert.doesNotMatch(parsed.design.background.svg, /script|onclick/);
    assert.equal(parsed.design.background.image, '');
    assert.equal(parsed.sampleContent.logo, '');
});

test('reconcilePresetId keeps the id only while the design equals the preset', () => {
    const d = structuredClone(getPreset('ribbon').design);
    assert.equal(reconcilePresetId(d).presetId, 'ribbon');
    d.shape.radius = 20;
    assert.equal(reconcilePresetId(normalizeDesign(d)).presetId, null);
    assert.equal(reconcilePresetId({ ...getPreset('glass').design, presetId: 'unknown' }).presetId, null);
    for (const p of PRESETS) assert.equal(reconcilePresetId(structuredClone(p.design)).presetId, p.id);
});

test('next cue skips live panels and wraps; none when all are live', () => {
    const mk = (...live) => live.map((display) => ({ display }));
    assert.equal(nextCueIndex(mk(false, false, false), 0), 0);
    assert.equal(nextCueIndex(mk(true, false, false), 1), 1);
    assert.equal(nextCueIndex(mk(true, false, false), 0), 1); // panel 01 taken by its tally: cue = 1
    assert.equal(nextCueIndex(mk(false, true, true), 1), 0); // wraps
    assert.equal(nextCueIndex(mk(true, true), 0), -1);
    assert.equal(nextCueIndex([], 0), -1);
    assert.equal(nextCueIndex(mk(false, false), 7), 1); // stale cue beyond the list
    assert.equal(cueAfter(2, 3), 0);
    assert.equal(cueAfter(0, 0), 0);
});

test('library entries keep their sample content through state, backup and design files', () => {
    const sample = { title: 'Mine', subtitle: 'Own text', tickerItems: ['a', 'b'] };
    const entry = normalizeLibraryEntry({ id: 'd1', name: 'Look', design: getPreset('ribbon').design, sampleContent: sample });
    assert.equal(entry.sampleContent.title, 'Mine');
    assert.equal(entry.sampleContent.imageWidth, 400);
    assert.equal(normalizeLibraryEntry({ name: 'x' }).sampleContent, null);
    assert.equal(normalizeLibraryEntry({ name: 'x', sampleContent: { title: 5 } }).sampleContent, null);
    assert.deepEqual(normalizeState({ designs: [entry] }).designs[0], entry);
    const back = parseImportAll(exportJson({ rev: 1, cue: 0, panels: [], designs: [entry] }));
    assert.deepEqual(back.designs[0].sampleContent, entry.sampleContent);
    assert.equal(panelFromDesign(entry).content.title, 'Mine');
    const file = parseDesignFile(exportDesignFile({ name: 'N', design: entry.design, sampleContent: entry.sampleContent }));
    assert.deepEqual(libraryEntryFromFile(file).sampleContent, entry.sampleContent);
    assert.equal(libraryEntryFromFile(parseDesignFile(exportDesignFile({ name: 'N', design: entry.design }))).sampleContent, null);
});
