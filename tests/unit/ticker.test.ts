import { test } from 'vitest';
import assert from 'node:assert/strict';
import { applyDesign } from '../../src/shared/presets/applyDesign';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { normalizeContent } from '../../src/shared/model/normalizeContent';
import { normalizeState } from '../../src/shared/model/normalizeState';
import { readState } from '../../src/shared/sync/readState';
import { applyState } from '../../src/shared/states/applyState';
import { nextTickerSnapshot } from '../../src/shared/ticker/nextTickerSnapshot';
import { normalizeTickerEntries } from '../../src/shared/ticker/normalizeTickerEntries';
import { tickerEntryStatus } from '../../src/shared/ticker/tickerEntryStatus';
import { tickerItemsOf } from '../../src/shared/ticker/tickerItemsOf';
import { withTickerEntries } from '../../src/shared/ticker/withTickerEntries';
import { newTickerEntry } from '../../src/shared/ticker/newTickerEntry';
import { tickerStatuses } from '../../src/dock/model/tickerStatuses';
import { copyContentKeys } from '../../src/editor/model/copyContentKeys';
import { changedContentKeys } from '../../src/editor/model/changedContentKeys';

const entry = (id: string, text: string, enabled = true) => ({ id, text, enabled });

test('migration: the old item list becomes enabled entries, and the old field keeps mirroring the enabled ones', () => {
    const c = normalizeContent({ tickerItems: ['One', 'Two {clock.time}'] });
    assert.deepEqual(c.tickerEntries, [entry('e1', 'One'), entry('e2', 'Two {clock.time}')]);
    assert.deepEqual(c.tickerItems, ['One', 'Two {clock.time}']);
    // entries win when both are there; off entries are not in the mirror; unknown fields of an entry stay
    const both = normalizeContent({ tickerItems: ['old'], tickerEntries: [{ id: 'a', text: 'A', enabled: true, colour: 'red' }, { id: 'b', text: 'B', enabled: false }] });
    assert.deepEqual(both.tickerEntries[0], { id: 'a', text: 'A', enabled: true, colour: 'red' });
    assert.deepEqual(both.tickerItems, ['A']);
    assert.deepEqual(normalizeContent(both), both);
});

test('entries are validated: ids made unique, texts capped, junk dropped', () => {
    const e = normalizeTickerEntries([{ id: 'a', text: 'x'.repeat(900), enabled: 1 }, { id: 'a', text: 'dup', enabled: true }, 'junk', null, { text: 'no id', enabled: true }], undefined);
    assert.equal(e.length, 3);
    assert.equal(e[0].text.length, 500);
    assert.equal(e[0].enabled, false);
    assert.equal(new Set(e.map((x) => x.id)).size, 3);
    assert.deepEqual(normalizeTickerEntries(undefined, 'nope'), []);
    assert.equal(normalizeTickerEntries(Array.from({ length: 300 }, (_, i) => ({ id: 'i' + i })), undefined).length, 100);
    assert.equal(newTickerEntry().enabled, false);
});

test('only enabled entries that say something scroll', () => {
    assert.deepEqual(tickerItemsOf([entry('a', 'A'), entry('b', 'B', false), entry('c', '  ')]).map((e) => e.id), ['a']);
});

test('old stored states and panels still read, and entries survive the state round trip', () => {
    const p = { ...defaultPanel('ticker'), content: { tickerItems: ['Legacy'], label: 'X' } };
    const s = readState({ panels: [p] });
    assert.deepEqual(s.panels[0].content.tickerEntries.map((x) => x.text), ['Legacy']);
    const again = normalizeState(JSON.parse(JSON.stringify(s)));
    assert.deepEqual(again.panels[0].content.tickerEntries, s.panels[0].content.tickerEntries);
    const preset = defaultPanel('ticker');
    assert.ok(preset.content.tickerEntries.length >= 2 && preset.content.tickerEntries.every((x) => x.enabled));
});

test('a design applied to a panel fills the ticker entries from the sample only when it has none', () => {
    const p = defaultPanel('classic');
    applyDesign(p, defaultPanel('ticker').design, { tickerItems: ['S1', 'S2'], label: 'LIVE' });
    assert.deepEqual(p.content.tickerEntries.map((e) => e.text), ['S1', 'S2']);
    withTickerEntries(p.content, [entry('z', 'mine', false)]);
    applyDesign(p, defaultPanel('ticker').design, { tickerItems: ['S1', 'S2'] });
    assert.deepEqual(p.content.tickerEntries.map((e) => e.text), ['mine']);
    assert.deepEqual(p.content.tickerItems, []);
});

test('a state that sets the ticker list replaces the entries (all on)', () => {
    const c = normalizeContent({ tickerEntries: [entry('a', 'A', false)] });
    const out = applyState(c, { tickerItems: ['X', 'Y'] } as never);
    assert.deepEqual(out.tickerEntries.map((e) => [e.text, e.enabled]), [['X', true], ['Y', true]]);
});

test('the editor copies changed ticker entries to a panel', () => {
    const before = normalizeContent({ tickerEntries: [entry('a', 'A')] });
    const after = normalizeContent({ tickerEntries: [entry('a', 'A2'), entry('b', 'B', false)] });
    assert.deepEqual(changedContentKeys(before, after), ['tickerEntries']);
    const target = normalizeContent({ tickerEntries: [entry('a', 'A')], title: 'keep' });
    copyContentKeys(target, after, ['tickerEntries']);
    assert.deepEqual(target.tickerEntries, after.tickerEntries);
    assert.deepEqual(target.tickerItems, ['A2']);
    assert.equal(target.title, 'keep');
});

// ---- adopting changes at the wrap of the loop (a fake loop clock drives the "events") ----
test('snapshot: edits wait for the wrap while the ticker is on air, and apply at once when it is not', () => {
    let latest = [entry('a', 'A'), entry('b', 'B')];
    let playing = nextTickerSnapshot([], latest, false, false); // first build
    assert.deepEqual(playing.map((e) => e.text), ['A', 'B']);

    // a fake loop clock: events are 'edit' (the entries change) and 'wrap' (the loop ends)
    const log: string[] = [];
    const run = (event: 'edit' | 'wrap', onAir = true) => {
        playing = nextTickerSnapshot(playing, latest, event === 'wrap', onAir);
        log.push(event + ':' + playing.map((e) => e.text).join('|'));
    };
    latest = [entry('a', 'A edited'), entry('b', 'B')];
    run('edit');
    latest = [entry('a', 'A edited'), entry('b', 'B'), entry('c', 'C', false)];
    run('edit');
    latest = [entry('a', 'A edited'), entry('b', 'B'), entry('c', 'C', true)];
    run('edit');
    latest = [entry('b', 'B'), entry('a', 'A edited'), entry('c', 'C')]; // reordered
    run('edit');
    assert.deepEqual(playing.map((e) => e.text), ['A', 'B'], 'nothing on the track changed mid-loop');
    run('wrap');
    assert.deepEqual(playing.map((e) => e.text), ['B', 'A edited', 'C']);
    // the wrap with nothing new keeps the very same snapshot (so the track is not rebuilt)
    const same = playing;
    run('wrap');
    assert.equal(playing, same);
    // disabling and removing wait for the wrap too
    latest = [entry('b', 'B'), entry('c', 'C', false)];
    run('edit');
    assert.equal(playing.length, 3);
    run('wrap');
    assert.deepEqual(playing.map((e) => e.id), ['b']);
    // not on air: a change applies immediately
    latest = [entry('x', 'X')];
    run('edit', false);
    assert.deepEqual(playing.map((e) => e.id), ['x']);
    assert.equal(log.length, 9);
});

test('snapshot: placeholders are part of the text, so they are not re-adopted when only values change', () => {
    const latest = [entry('a', 'Time {clock.time}')];
    const playing = nextTickerSnapshot([], latest, false, false);
    assert.equal(nextTickerSnapshot(playing, [entry('a', 'Time {clock.time}')], true, true), playing);
});

// ---- status of a row in the dock ----
test('status: on air, queued (enabled or edited, not on the track yet), leaving and off', () => {
    const playing = [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }];
    assert.equal(tickerEntryStatus(entry('a', 'A'), playing), 'on-air');
    assert.equal(tickerEntryStatus(entry('a', 'A edited'), playing), 'queued');
    assert.equal(tickerEntryStatus(entry('c', 'C'), playing), 'queued');
    assert.equal(tickerEntryStatus(entry('c', 'C', false), playing), 'off');
    assert.equal(tickerEntryStatus(entry('b', 'B', false), playing), 'leaving');
    assert.equal(tickerEntryStatus(entry('a', 'A'), null), 'queued');
    assert.equal(tickerEntryStatus(entry('a', 'A', false), null), 'off');
});

test('status per panel: only a live panel has anything on air', () => {
    const p = defaultPanel('ticker');
    withTickerEntries(p.content, [entry('a', 'A'), entry('b', 'B', false)]);
    const playing = [{ id: 'a', text: 'A' }];
    p.display = true;
    assert.deepEqual([...tickerStatuses(p, playing)], [['a', 'on-air'], ['b', 'off']]);
    p.display = false;
    assert.deepEqual([...tickerStatuses(p, playing)], [['a', 'queued'], ['b', 'off']]);
    p.display = true;
    assert.equal(tickerStatuses(p, undefined).get('a'), 'queued');
});
