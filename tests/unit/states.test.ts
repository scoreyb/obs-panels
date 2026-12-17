import { renderTemplate } from '../../src/shared/template/renderTemplate';
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { normalizeDesign } from '../../src/shared/design/normalizeDesign';
import { normalizeContentFor } from '../../src/shared/model/normalizeContentFor';
import { normalizePanel } from '../../src/shared/model/normalizePanel';
import { MAX_STATES } from '../../src/shared/states/MAX_STATES';
import { applyState } from '../../src/shared/states/applyState';
import { conditionLabel } from '../../src/shared/states/conditionLabel';
import { matchState } from '../../src/shared/states/matchState';
import { parseCondition } from '../../src/shared/states/parseCondition';
import { rejectedConditions } from '../../src/shared/states/rejectedConditions';
import { createToolset } from '../../src/tools/createToolset';
import { defaultPanelSettings } from '../../src/tools/defaultPanelSettings';
import { getTool } from '../../src/tools/getTool';
import { normalizeTool } from '../../src/tools/normalizeTool';
import { pruneToolSettings } from '../../src/tools/pruneToolSettings';
import { resolveToolConfig } from '../../src/tools/resolveToolConfig';
import { withPanelSettings } from '../../src/tools/withPanelSettings';
import { toolInputs } from '../../src/dock/model/toolInputs';
import { stateReadout } from '../../src/dock/model/stateReadout';
import { toolReadout } from '../../src/dock/model/toolReadout';
import { conditionOptions } from '../../src/editor/model/conditionOptions';
import { renameTokenInStates } from '../../src/editor/model/renameTokenInStates';
import { defaultPanel } from '../../src/shared/model/defaultPanel';

test('condition parsing: a name, optionally negated, nothing else', () => {
    assert.deepEqual(parseCondition('clock.done'), { name: 'clock.done', not: false });
    assert.deepEqual(parseCondition(' ! showclock '), { name: 'showclock', not: true });
    assert.deepEqual(parseCondition('!show_clock'), { name: 'show_clock', not: true });
    for (const bad of ['a && b', 'a.b.c', '', '!', 'Clock.done', 'a == 1', 'a || b', 5, null, undefined, '1a']) assert.equal(parseCondition(bad), null, String(bad));
});

test('state normalisation: invalid when dropped, canonical form, limit, unknown fields kept', () => {
    const d = normalizeDesign({
        states: [{ when: '! x', title: 'T', body: '', items: ['a', 3], hide: true, future: { a: 1 } }, { when: 'x && y', title: 'no' }, 'str', null, { when: 'y', title: 5, hide: false }],
    });
    assert.deepEqual(d.states, [{ when: '!x', title: 'T', body: '', items: ['a'], hide: true, future: { a: 1 } }, { when: 'y' }]);
    assert.deepEqual(normalizeDesign(d).states, d.states);
    assert.equal(normalizeDesign({ states: Array.from({ length: 30 }, () => ({ when: 'a' })) }).states.length, MAX_STATES);
    assert.deepEqual(normalizeDesign({}).states, []);
    assert.deepEqual(rejectedConditions({ states: [{ when: 'ok' }, { when: 'a && b' }, { title: 'x' }] }), ['a && b', '']);
});

const countdown = (extra = {}) => normalizeDesign({
    params: [{ id: 'minutes', type: 'number', default: 1 }, { id: 'showclock', type: 'toggle', default: false }],
    tools: [{ id: 'clock', kind: 'countdown', duration: '{minutes}m' }],
    states: [{ when: 'clock.done', title: 'Show starting soon', body: '' }, { when: '!showclock', subtitle: 'no clock', hide: true }],
    ...extra,
});

test('first matching state wins; conditions read tool values and params', () => {
    const d = countdown();
    const at = (t: number, content = {}) => createToolset(d, { content }, { now: () => t, shownAt: 0 });
    assert.equal(matchState(d.states, at(1000).raw), 1); // not done, showclock off -> second
    assert.equal(matchState(d.states, at(1000, { params: { showclock: true } }).raw), -1);
    assert.equal(matchState(d.states, at(61_000, { params: { showclock: true } }).raw), 0);
    assert.equal(matchState(d.states, at(61_000).raw), 0); // first wins over the second
    assert.equal(matchState(d.states, () => undefined), 1);
    assert.equal(matchState([{ when: 'nothere' }], () => undefined), -1);
});

test('a state overrides only what it sets; empty string shows nothing', () => {
    const c = normalizeContentFor({ params: [], tools: [] }, { title: 'A', subtitle: 'B', body: 'C', items: ['x'] });
    const s = applyState(c, { when: 'a', title: 'New', body: '', items: [] });
    assert.deepEqual([s.title, s.subtitle, s.body, s.items], ['New', 'B', '', []]);
    assert.equal(c.title, 'A'); // untouched
    assert.equal(applyState(c, null), c);
    assert.equal(applyState(c, { when: 'a', hide: true }).title, 'A');
});

test('editor helpers: condition options, renaming rewrites states', () => {
    const d = countdown();
    assert.deepEqual(conditionOptions(d).map((o) => o.name), ['showclock', 'clock.done']);
    assert.equal(conditionLabel(d, 'clock.done'), 'clock: Finished');
    assert.equal(conditionLabel(d, 'gone.done'), null);
    d.states[0].title = 'In {clock.remaining|mm:ss}';
    renameTokenInStates(d, 'clock', 'timer');
    assert.equal(d.states[0].when, 'timer.done');
    assert.equal(d.states[0].title, 'In {timer.remaining|mm:ss}');
    renameTokenInStates(d, 'showclock', 'show');
    assert.equal(d.states[1].when, '!show');
});

test('dock readouts: state and tool, live panels only', () => {
    const p = defaultPanel('classic');
    p.design = countdown();
    p.shownAt = 0;
    assert.equal(stateReadout(p, 61_000), null); // off air
    p.display = true;
    const r = stateReadout(p, 61_000)!;
    assert.deepEqual(r, { label: 'clock: Finished', not: false, result: 'Show starting soon', hide: false });
    assert.equal(stateReadout(p, 1000)!.hide, true);
    p.content.params = { showclock: true };
    assert.equal(stateReadout(p, 1000), null);
    p.design.tools.push({ id: 'r', kind: 'rotate', items: ['a long item '.repeat(10)], every: 10, panelSettings: [] });
    p.design.tools = [p.design.tools[1], p.design.tools[0]];
    const item = toolReadout(p, 1000)!;
    assert.equal(item.kind, 'item');
    assert.ok(item.text.length <= 32 && item.text.endsWith('…'));
    p.design.tools = [{ id: 'u', kind: 'countup' }];
    assert.deepEqual(toolReadout(p, 65_000), { kind: 'countup', done: false, text: '01:05' });
});

test('tool settings: panelSettings are normalised to known names, defaults are content-like', () => {
    assert.deepEqual(normalizeTool({ id: 'r', kind: 'rotate', panelSettings: ['items', 'nope', 'items', 3] })!.panelSettings, ['items']);
    assert.deepEqual(normalizeTool({ id: 'r', kind: 'rotate' })!.panelSettings, []);
    assert.deepEqual(defaultPanelSettings(getTool('rotate')!), ['items']);
    assert.deepEqual(defaultPanelSettings(getTool('countdown')!), ['duration', 'start', 'target']);
    assert.deepEqual(defaultPanelSettings(getTool('counter')!), ['start']);
    assert.deepEqual(defaultPanelSettings(getTool('clock')!), []);
});

test('panel tool settings: normalised with the setting schema, unknown kept, panel value wins only where flagged', () => {
    const d = normalizeDesign({ tools: [{ id: 'r', kind: 'rotate', items: ['d1'], every: 5, panelSettings: ['items'] }] });
    const c = normalizeContentFor(d, { toolSettings: { r: { items: ['a', 'b'], every: '30', future: 'x' }, gone: { items: ['z'] } } });
    assert.deepEqual(c.toolSettings, { r: { items: ['a', 'b'], every: 30, future: 'x' } });
    assert.deepEqual(pruneToolSettings(d.tools, { r: { every: 'junk' } }), { r: { every: 10 } });
    const eff = withPanelSettings(d.tools[0], c);
    assert.deepEqual([eff.items, eff.every], [['a', 'b'], 5]); // every is not flagged
    assert.equal(withPanelSettings(d.tools[0], { toolSettings: {} }), d.tools[0]);
    const p = normalizePanel({ design: d, content: { toolSettings: { r: { items: ['a', 'b'] } } } });
    assert.deepEqual(p.content.toolSettings.r.items, ['a', 'b']);
    const set = createToolset(d, p, { now: () => 2_000, shownAt: 0 });
    assert.deepEqual(set.values(), { 'r.item': 'a', 'r.index': 1 });
    const set2 = createToolset(d, p, { now: () => 7_000, shownAt: 0 });
    assert.equal(set2.values()['r.item'], 'b');
    assert.equal(createToolset(d, { content: {} }, { now: () => 0, shownAt: 0 }).values()['r.item'], 'd1');
});

test('whole-value field references work for every setting type, lists included', () => {
    const d = normalizeDesign({
        params: [{ id: 'names', type: 'list', default: ['x', 'y'] }, { id: 'len', type: 'duration', default: 90 }, { id: 'mood', type: 'choice', options: [{ value: 'a', label: 'Alpha' }], default: 'a' }],
        tools: [{ id: 'r', kind: 'rotate', items: ['{names}'], every: '{len}' }, { id: 'q', kind: 'rotate', items: '{names}', every: 5 }],
    });
    assert.equal(d.tools[1].items, '{names}');
    const set = createToolset(d, { content: { params: { names: ['p', 'q', 'r'] } } }, { now: () => 91_000, shownAt: 0 });
    assert.equal(set.values()['r.item'], 'q');
    assert.equal(set.values()['q.item'], 'p');
    const mod = getTool('rotate')!;
    assert.deepEqual(resolveToolConfig(mod, { items: ['a {names}'], every: 7 }, () => 'N').items, ['a N']); // part of a line: plain template
    assert.deepEqual(resolveToolConfig(mod, { items: ['{names}'] }, () => 'N', () => undefined).items, ['N']); // unknown field: plain template
});

test('dock tool inputs: one per flagged setting, with the value the panel runs with', () => {
    const p = defaultPanel('classic');
    p.design = normalizeDesign({ tools: [{ id: 'r', kind: 'rotate', items: ['d'], panelSettings: ['items', 'every'] }, { id: 'c', kind: 'clock' }] });
    let inputs = toolInputs(p);
    assert.deepEqual(inputs.map((i) => [i.toolId, i.tool, i.setting.id, i.value]), [['r', 'Rotate', 'items', ['d']], ['r', 'Rotate', 'every', 10]]);
    p.content.toolSettings = { r: { items: ['own'] } };
    inputs = toolInputs(p);
    assert.deepEqual(inputs[0].value, ['own']);
    p.design.tools[0].panelSettings = [];
    assert.deepEqual(toolInputs(p), []);
});

test('every tool kind: each setting a panel may set reaches the running toolset, and a changed value changes it', () => {
    const NOW = Date.parse('2026-03-14T16:42:07Z');
    const base = { shownAt: NOW - 3000 };
    const probe = (kind: string, id: string, setting: Record<string, unknown>, over: Record<string, unknown>) => {
        const mod = getTool(kind)!;
        const design = normalizeDesign({ tools: [{ id, kind, ...setting, panelSettings: mod.settings.map((s) => s.id) }] });
        const a = createToolset(design, normalizePanel({ design, content: {} }), { now: () => NOW, ...base }).values();
        const own = normalizePanel({ design, content: { toolSettings: { [id]: over } } });
        const b = createToolset(own.design, own, { now: () => NOW, ...base }).values();
        return { a, b, own };
    };
    // clock: choice and toggle
    let r = probe('clock', 'clock', {}, { format: '12h' });
    const time = (v: Record<string, unknown>) => renderTemplate('{clock.time}', v);
    assert.notEqual(time(r.a), time(r.b));
    assert.match(time(r.b), / [AP]M$/);
    r = probe('clock', 'clock', {}, { seconds: true });
    assert.equal(time(r.b).split(':').length, 3);
    assert.equal(r.own.content.toolSettings.clock.seconds, true);
    // countdown: duration, start (+ target)
    r = probe('countdown', 'c', { duration: 600 }, { duration: 60 });
    assert.equal(r.a['c.remaining'], 597);
    assert.equal(r.b['c.remaining'], 57);
    r = probe('countdown', 'c', { duration: 600 }, { start: 'time', target: '16:43' });
    assert.equal(r.b['c.remaining'], 53);
    // rotate / random: items and every
    r = probe('rotate', 'r', { items: ['a', 'b'], every: 10 }, { items: ['x', 'y', 'z'], every: 1 });
    assert.equal(r.a['r.item'], 'a');
    assert.equal(r.b['r.item'], 'x'.repeat(0) + ['x', 'y', 'z'][3 % 3]);
    r = probe('random', 'q', { items: ['a'], every: 10 }, { items: ['only'] });
    assert.equal(r.b['q.item'], 'only');
    // counter: start
    r = probe('counter', 'k', { start: 0 }, { start: 7 });
    assert.deepEqual([r.a['k.count'], r.b['k.count']], [0, 7]);
    // count up has no settings to set; a tool never leaks a value a design did not flag
    const design = normalizeDesign({ tools: [{ id: 'k', kind: 'counter', start: 0 }] });
    const unflagged = normalizePanel({ design, content: { toolSettings: { k: { start: 9 } } } });
    assert.equal(createToolset(design, unflagged, { now: () => NOW }).values()['k.count'], 0);
    // and the stored panel values follow the setting schema (a toggle stays a boolean, a choice one of its options)
    assert.deepEqual(probe('clock', 'clock', {}, { format: 'nonsense', seconds: 'yes' }).own.content.toolSettings.clock, { format: '24h', seconds: false });
});
