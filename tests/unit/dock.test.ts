import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import ParamField from '../../src/ui/components/ParamField.vue';
import { checkDuration } from '../../src/ui/fields/checkDuration';
import { checkNumber } from '../../src/ui/fields/checkNumber';
import { anchorLabel } from '../../src/shared/design/anchorLabel';
import { toolReadout } from '../../src/dock/model/toolReadout';
import { hexOf } from '../../src/ui/model/hexOf';
import { metaParts } from '../../src/dock/model/metaParts';
import { splitLines } from '../../src/ui/model/splitLines';
import { cueNext } from '../../src/dock/mutations/cueNext';
import { duplicatePanel } from '../../src/dock/mutations/duplicatePanel';
import { hideAll } from '../../src/dock/mutations/hideAll';
import { movePanel } from '../../src/dock/mutations/movePanel';
import { removePanel } from '../../src/dock/mutations/removePanel';
import { toggleLive } from '../../src/dock/mutations/toggleLive';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { emptyState } from '../../src/shared/model/emptyState';
import type { AppState } from '../../src/shared/model/AppState';

const stateOf = (n: number): AppState => {
    const s = emptyState();
    s.panels = Array.from({ length: n }, (_, i) => ({ ...defaultPanel('classic'), id: 'p' + i, name: 'P' + i }));
    return s;
};
const liveIds = (s: AppState) => s.panels.filter((p) => p.display).map((p) => p.id);

test('tally: going live moves the cue to the next panel, going off leaves it', () => {
    const s = stateOf(3);
    toggleLive(s, 'p1');
    assert.deepEqual(liveIds(s), ['p1']);
    assert.equal(s.cue, 2);
    assert.equal(typeof s.panels[1].shownAt, 'number');
    toggleLive(s, 'p0');
    assert.equal(s.cue, 1);
    toggleLive(s, 'p1');
    assert.equal(s.cue, 1);
    assert.deepEqual(liveIds(s), ['p0']);
    toggleLive(s, 'nope');
});

test('next cue shows the next panel that is not live, hides the rest and wraps round', () => {
    const s = stateOf(3);
    cueNext(s);
    assert.deepEqual(liveIds(s), ['p0']);
    assert.equal(s.cue, 1);
    cueNext(s);
    assert.deepEqual(liveIds(s), ['p1']);
    cueNext(s);
    cueNext(s);
    assert.deepEqual(liveIds(s), ['p0']);
    assert.equal(s.cue, 1);
    toggleLive(s, 'p1');
    toggleLive(s, 'p2');
    const rev = JSON.stringify(s);
    cueNext(s); // everything live: nothing to cue
    assert.equal(JSON.stringify(s), rev);
    hideAll(s);
    assert.deepEqual(liveIds(s), []);
});

test('duplicate, move and remove', () => {
    const s = stateOf(3);
    toggleLive(s, 'p1');
    s.panels[1].toolState = { votes: { count: 4 } };
    const copy = duplicatePanel(s, 'p1');
    assert.equal(s.panels[2].id, copy);
    assert.equal(s.panels[2].name, 'P1 copy');
    assert.equal(s.panels[2].display, false);
    assert.equal(s.panels[2].shownAt, null);
    assert.deepEqual(s.panels[2].toolState, {});
    assert.equal(duplicatePanel(s, 'nope'), null);
    movePanel(s, 'p0', -1);
    assert.equal(s.panels[0].id, 'p0');
    movePanel(s, 'p0', 1);
    assert.deepEqual(s.panels.map((p) => p.id).slice(0, 2), ['p1', 'p0']);
    movePanel(s, 'p2', 1);
    removePanel(s, 'p0');
    assert.equal(s.panels.length, 3);
    removePanel(s, 'nope');
    assert.equal(s.panels.length, 3);
});

test('card meta line and anchor labels', () => {
    assert.equal(anchorLabel('center'), 'Centre');
    assert.equal(anchorLabel('bottom-left'), 'Bottom left');
    const p = defaultPanel('neon');
    assert.deepEqual(metaParts(p).length, 3);
    assert.equal(metaParts(p)[0], 'Neon loop');
    p.design.presetId = null;
    assert.equal(metaParts(p)[0], 'Custom');
});

test('countdown readout: only for a live panel with a countdown', () => {
    const p = defaultPanel('classic');
    p.design.tools = [{ id: 'cd', kind: 'countdown', duration: 600 }];
    assert.equal(toolReadout(p, 1000), null); // off air
    p.display = true;
    p.shownAt = 1000;
    assert.deepEqual(toolReadout(p, 1000 + 60_000), { kind: 'countdown', done: false, text: '09:00' });
    assert.deepEqual(toolReadout(p, 1000 + 700_000), { kind: 'countdown', done: true, text: '00:00' });
    p.design.tools = [];
    assert.equal(toolReadout(p, 1000), null);
});

test('settings input checks', () => {
    const n = { min: 1, max: 10 };
    assert.deepEqual(checkNumber('5', n), { ok: true, value: 5 });
    assert.deepEqual(checkNumber('', n), { ok: false, error: 'invalid' });
    assert.deepEqual(checkNumber('abc', n), { ok: false, error: 'invalid' });
    assert.deepEqual(checkNumber('11', n), { ok: false, error: 'range' });
    assert.deepEqual(checkNumber('0', n), { ok: false, error: 'range' });
    const d = { min: 5, max: 3600 };
    assert.deepEqual(checkDuration('1m30s', d), { ok: true, value: 90 });
    assert.deepEqual(checkDuration('5:00', d), { ok: true, value: 300 });
    assert.deepEqual(checkDuration('soon', d), { ok: false, error: 'invalid' });
    assert.deepEqual(checkDuration('2s', d), { ok: false, error: 'range' });
});

test('small text helpers', () => {
    assert.deepEqual(splitLines('a\n\n  \nb\n'), ['a', 'b']);
    assert.equal(hexOf('#ABCDEF'), '#abcdef');
    assert.equal(hexOf('#fa0'), '#ffaa00');
    assert.equal(hexOf('red'), '#ffffff');
});

const render = (param: object, value: unknown) =>
    renderToString(createSSRApp({ render: () => h(ParamField, { param: { id: 'x', label: 'X', default: value, ...param } as never, value: value as never, id: 'fid' }) }));

test('param field: one input per setting type', async () => {
    const num = await render({ type: 'number', min: 1, max: 9, step: 1, unit: 'min', help: 'Hint' }, 4);
    assert.match(num, /<input[^>]*id="fid"[^>]*type="number"[^>]*min="1"[^>]*max="9"[^>]*value="4"/);
    assert.match(num, /<span class="unit">min<\/span>/);
    assert.match(num, /<p class="field-msg" role="status" hidden>/);
    assert.match(num, /<p class="field-help">Hint<\/p>/);
    const dur = await render({ type: 'duration', min: 1, max: 3600 }, 90);
    assert.match(dur, /type="text"[^>]*value="1m30s"/);
    assert.match(dur, /placeholder="10m, 90s, 1h30m or 5:00"/);
    const choice = await render({ type: 'choice', options: [{ value: 'a', label: 'Aa' }, { value: 'b', label: 'Bb' }] }, 'b');
    assert.match(choice, /<option value="a">Aa<\/option><option value="b" selected>Bb<\/option>/);
    const toggle = await render({ type: 'toggle' }, true);
    assert.match(toggle, /<label class="check" for="fid">[^]*type="checkbox"[^>]*checked/);
    const list = await render({ type: 'list' }, ['a', 'b']);
    assert.match(list, /<textarea[^>]*rows="3"[^>]*>a\nb<\/textarea>/);
    const colour = await render({ type: 'colour' }, '#abc');
    assert.match(colour, /type="color"[^>]*value="#aabbcc"/);
    assert.match(colour, /<span class="mono-val">#abc<\/span>/);
    const text = await render({ type: 'text' }, 'hi');
    assert.match(text, /maxlength="500"[^>]*value="hi"|value="hi"[^>]*maxlength="500"/);
});
