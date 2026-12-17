import test from 'node:test';
import assert from 'node:assert/strict';
import { backgroundCss, defaultPanel, exportJson, nextRev, normalizePanel, normalizeState, parseImport } from '../src/shared/model.js';

test('normalizePanel fills defaults and drops junk', () => {
    const p = normalizePanel({ id: 'a', kind: 'text', bogus: 1, content: { title: { text: 'Hi', size: 'big' } }, position: 'nowhere' });
    assert.equal(p.id, 'a');
    assert.equal(p.kind, 'text');
    assert.equal(p.content.title.text, 'Hi');
    assert.equal(p.content.title.size, 48);
    assert.equal(p.position, 'top-right');
    assert.equal('bogus' in p, false);
});

test('null margins survive normalisation, bad ones fall back', () => {
    const p = normalizePanel({ margins: { top: null, left: 'x', right: 7 } });
    assert.equal(p.margins.top, null);
    assert.equal(p.margins.left, 50);
    assert.equal(p.margins.right, 7);
});

test('normalizeState removes duplicate ids and survives garbage', () => {
    assert.deepEqual(normalizeState('nope').panels, []);
    const s = normalizeState({ rev: 5, panels: [{ id: 'x' }, { id: 'x' }, { id: 'y' }] });
    assert.deepEqual(s.panels.map((p) => p.id), ['x', 'y']);
    assert.equal(s.rev, 5);
});

test('export then import round-trips with fresh ids and hidden panels', () => {
    const original = { rev: 1, cue: 0, panels: [{ ...defaultPanel('bullets'), display: true }] };
    const imported = parseImport(exportJson(original));
    assert.equal(imported.length, 1);
    assert.notEqual(imported[0].id, original.panels[0].id);
    assert.equal(imported[0].display, false);
    assert.deepEqual(imported[0].content.list.items, original.panels[0].content.list.items);
});

test('parseImport rejects documents without panels', () => {
    assert.throws(() => parseImport('{"a":1}'));
    assert.throws(() => parseImport('not json'));
});

test('nextRev is strictly increasing', () => {
    const far = Date.now() + 100000;
    assert.equal(nextRev(far), far + 1);
});

test('backgroundCss applies opacity to hex colours', () => {
    assert.equal(backgroundCss({ background: '#ff0000', opacity: 50 }), 'rgba(255, 0, 0, 0.5)');
});
