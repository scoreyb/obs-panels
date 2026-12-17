import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { normalizeState } from '../../src/shared/model/normalizeState';
import { STATE_SCHEMA } from '../../src/shared/model/STATE_SCHEMA';
import { STORAGE_KEY } from '../../src/shared/model/STORAGE_KEY';
import { readState } from '../../src/shared/sync/readState';
import { StateStore } from '../../src/shared/sync/StateStore';

/** A state as a newer build might write it: fields this build has never heard of at every level. */
function newerState() {
    const panel = defaultPanel('classic');
    const raw: any = JSON.parse(JSON.stringify({ schema: 9, rev: 5, cue: 0, panels: [panel], designs: [], show: { name: 'Friday' } }));
    raw.panels[0].tags = ['a', 'b'];
    raw.panels[0].content.pronouns = 'she/her';
    raw.panels[0].design.mood = 'calm';
    raw.panels[0].design.layout.rotation = 4;
    raw.panels[0].design.shape.border.dash = [4, 2];
    raw.panels[0].design.background.slice.mode = 'repeat';
    raw.designs = [{ id: 'd1', name: 'Mine', design: { ...raw.panels[0].design, mood: 'bold' }, sampleContent: { title: 'Hi', extra: 1 }, createdAt: 3, starred: true }];
    return raw;
}

test('readState keeps fields it does not know, on the state, panels, designs and library entries', () => {
    const raw = newerState();
    const s: any = readState(raw);
    assert.deepEqual(s.show, { name: 'Friday' });
    assert.deepEqual(s.panels[0].tags, ['a', 'b']);
    assert.equal(s.panels[0].content.pronouns, 'she/her');
    assert.equal(s.panels[0].design.mood, 'calm');
    assert.equal(s.panels[0].design.layout.rotation, 4);
    assert.deepEqual(s.panels[0].design.shape.border.dash, [4, 2]);
    assert.equal(s.panels[0].design.background.slice.mode, 'repeat');
    assert.equal(s.designs[0].starred, true);
    assert.equal(s.designs[0].design.mood, 'bold');
    assert.equal(s.designs[0].sampleContent.extra, 1);
    // what it does know is still normalised, and round-tripping changes nothing
    assert.equal(s.schema, 9);
    assert.deepEqual(readState(JSON.parse(JSON.stringify(s))), s);
});

test('readState does not bring back what normalising drops on purpose', () => {
    const raw = newerState();
    raw.panels.push(raw.panels[0]); // duplicate id
    raw.panels[0].design.layout.anchor = 'bogus';
    raw.panels[0].content.params = { gone: 1 }; // not declared by the design
    const s: any = readState(raw);
    assert.equal(s.panels.length, 1);
    assert.equal(s.panels[0].design.layout.anchor, 'bottom-left');
    assert.deepEqual(s.panels[0].content.params, {});
});

test('the schema is never lower than what was read, and old data is upgraded', () => {
    assert.equal(readState({ schema: 99 }).schema, 99);
    assert.equal(readState({ schema: 0 }).schema, STATE_SCHEMA);
    assert.equal(readState({ panels: [] }).schema, STATE_SCHEMA);
    assert.equal(normalizeState(null).schema, STATE_SCHEMA);
});

test('v2 panels are migrated, not carried', () => {
    const s: any = readState({ panels: [{ id: 'old', position: 'top-left', style: { background: '#000000' }, content: { title: { text: 'Hello' } } }] });
    assert.equal(s.panels[0].design.layout.anchor, 'top-left');
    assert.equal(s.panels[0].position, undefined);
    assert.equal(s.panels[0].style, undefined);
});

// ---- the store, with a minimal browser around it ----
let storage: Record<string, string>;
beforeEach(() => {
    storage = {};
    vi.stubGlobal('localStorage', { getItem: (k: string) => storage[k] ?? null, setItem: (k: string, v: string) => (storage[k] = v), removeItem: (k: string) => delete storage[k] });
    vi.stubGlobal('window', { addEventListener() {} });
});
afterEach(() => vi.unstubAllGlobals());

test('the store round-trips unknown fields and never writes a lower schema', () => {
    storage[STORAGE_KEY] = JSON.stringify(newerState());
    const store = new StateStore('dock', { onState() {} });
    assert.equal(store.state.schema, 9);
    store.update((s) => {
        s.panels[0].name = 'Renamed';
        s.schema = 1; // a mutation cannot lower it
    });
    const saved = JSON.parse(storage[STORAGE_KEY]);
    assert.equal(saved.schema, 9);
    assert.equal(saved.panels[0].name, 'Renamed');
    assert.equal(saved.panels[0].design.mood, 'calm');
    assert.deepEqual(saved.show, { name: 'Friday' });
    assert.equal(saved.designs[0].starred, true);
});

test('a stored state without a schema is written back with the current one', () => {
    storage[STORAGE_KEY] = JSON.stringify({ rev: 1, cue: 0, panels: [], designs: [] });
    const store = new StateStore('dock', { onState() {} });
    store.update(() => {});
    assert.equal(JSON.parse(storage[STORAGE_KEY]).schema, STATE_SCHEMA);
});
