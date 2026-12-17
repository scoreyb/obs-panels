import { test } from 'vitest';
import assert from 'node:assert/strict';
import { MAX_TOOLS } from '../../src/tools/MAX_TOOLS';
import { TOOLS } from '../../src/tools/TOOLS';
import { createToolset } from '../../src/tools/createToolset';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { exportDesignFile } from '../../src/shared/designfile/exportDesignFile';
import { exportJson } from '../../src/shared/model/exportJson';
import { formatClock } from '../../src/tools/clock/formatClock';
import { getTool } from '../../src/tools/getTool';
import { nextOccurrence } from '../../src/tools/countdown/nextOccurrence';
import { normalizeDesign } from '../../src/shared/design/normalizeDesign';
import { normalizePanel } from '../../src/shared/model/normalizePanel';
import { normalizeState } from '../../src/shared/model/normalizeState';
import { normalizeTool } from '../../src/tools/normalizeTool';
import { normalizeToolState } from '../../src/tools/normalizeToolState';
import { normalizeTools } from '../../src/tools/normalizeTools';
import { parseClockTime } from '../../src/tools/countdown/parseClockTime';
import { parseDesignFile } from '../../src/shared/designfile/parseDesignFile';
import { parseImportAll } from '../../src/shared/model/parseImportAll';
import { placeholderList } from '../../src/tools/placeholderList';
import { placeholderNames } from '../../src/tools/placeholderNames';
import { renameTemplateToken } from '../../src/shared/template/renameTemplateToken';
import { renderTemplate } from '../../src/shared/template/renderTemplate';
import { resolveToolConfig } from '../../src/tools/resolveToolConfig';
import { setDisplay } from '../../src/shared/model/setDisplay';
import { templateLookup } from '../../src/shared/params/templateLookup';

const clockAt = (t0) => {
    let t = t0;
    return { now: () => t, set: (v) => (t = v), tick: (ms) => (t += ms) };
};
const run = (design, panel?, env?) => createToolset(normalizeDesign(design), panel || { content: {} }, env);

test('every tool module has a valid schema and value list', () => {
    assert.deepEqual(TOOLS.map((t) => t.kind), ['countdown', 'countup', 'clock', 'random', 'rotate', 'counter']);
    for (const t of TOOLS) {
        assert.ok(t.label && t.settings.length && t.values.length, t.kind);
        assert.equal(typeof t.create, 'function');
    }
});

test('tool normalisation: kinds, ids, clashes, limit, settings', () => {
    const d = normalizeDesign({
        params: [{ id: 'minutes', type: 'number' }],
        tools: [{ id: 'c', kind: 'countdown', duration: '5m' }, { id: 'c', kind: 'clock' }, { id: 'minutes', kind: 'clock' }, { id: 'x', kind: 'evil' }, { id: 'Bad', kind: 'clock' }, 'str', null, { id: 'k', kind: 'clock', format: 'weird', seconds: 'yes' }],
    });
    assert.deepEqual(d.tools.map((t) => t.id), ['c', 'k']);
    assert.equal(d.tools[0].duration, 300);
    assert.equal(d.tools[1].format, '24h');
    assert.equal(d.tools[1].seconds, false);
    assert.equal(normalizeTools(Array.from({ length: 30 }, (_, i) => ({ id: 'c' + i, kind: 'clock' }))).length, MAX_TOOLS);
    assert.deepEqual(normalizeDesign(d), d);
    assert.deepEqual(normalizeDesign({}).tools, []);
    assert.equal(normalizeTool({ id: 'a', kind: 'countdown', extra: 1 }).extra, undefined);
});

test('settings may be templates (kept for number/duration/choice/toggle) and are resolved from fields', () => {
    const d = normalizeDesign({ params: [{ id: 'minutes', type: 'number', default: 1 }], tools: [{ id: 'c', kind: 'countdown', duration: '{minutes}m' }] });
    assert.equal(d.tools[0].duration, '{minutes}m');
    const lookup = templateLookup(d, { content: { params: { minutes: 3 } } });
    assert.equal(resolveToolConfig(getTool('countdown'), d.tools[0], lookup).duration, 180);
    assert.equal(resolveToolConfig(getTool('countdown'), { ...d.tools[0], duration: '{nope}' }, lookup).duration, 600); // unknown -> default
    assert.equal(resolveToolConfig(getTool('countdown'), { ...d.tools[0], duration: '{minutes}x' }, lookup).duration, 600);
    assert.equal(resolveToolConfig(getTool('clock'), { id: 'k', kind: 'clock', seconds: '{minutes}' }, lookup).seconds, false);
    assert.equal(resolveToolConfig(getTool('random'), { items: ['a {minutes}', 'b'], every: '{minutes}' }, lookup).items[0], 'a 3');
    assert.equal(resolveToolConfig(getTool('random'), { items: [], every: '{minutes}' }, lookup).every, 3);
});

test('countdown from shown, with done flag', () => {
    const c = clockAt(1_000_000);
    const set = run({ tools: [{ id: 'c', kind: 'countdown', duration: 60 }] }, null, { now: c.now, shownAt: 1_000_000 });
    assert.deepEqual(set.values(), { 'c.remaining': 60, 'c.done': false, 'c.elapsed': 0 });
    c.tick(15_500);
    assert.equal(set.values()['c.remaining'], 44.5);
    assert.equal(renderTemplate('{c.remaining|mm:ss}', set.lookup), '00:45');
    assert.equal(renderTemplate('{c.remaining}', set.lookup), '00:45'); // durations default to mm:ss
    c.tick(44_500);
    assert.equal(set.values()['c.done'], true);
    assert.equal(set.values()['c.remaining'], 0);
    c.tick(99_000);
    assert.equal(set.values()['c.remaining'], 0);
    assert.equal(set.values()['c.elapsed'], 60);
    assert.equal(renderTemplate('{c.done}', set.lookup), 'yes');
});

test('countdown reads minutes from a field', () => {
    const c = clockAt(0);
    const panel = { content: { params: { minutes: 2 } } };
    const set = run({ params: [{ id: 'minutes', type: 'number', default: 1 }], tools: [{ id: 'c', kind: 'countdown', duration: '{minutes}m' }] }, panel, { now: c.now, shownAt: 0 });
    assert.equal(set.values()['c.remaining'], 120);
    assert.equal(renderTemplate('Starts in {c.remaining|mm:ss} ({minutes} min)', set.lookup), 'Starts in 02:00 (2 min)');
});

test('countdown to a time of day, including past midnight', () => {
    assert.deepEqual(parseClockTime('9:05'), { h: 9, m: 5 });
    assert.equal(parseClockTime('24:00'), null);
    assert.equal(parseClockTime('12:60'), null);
    assert.equal(parseClockTime('noon'), null);
    const at = (h, m, s = 0) => new Date(2026, 5, 15, h, m, s).getTime();
    const mk = (shown, target) => {
        const c = clockAt(shown);
        return { c, set: run({ tools: [{ id: 'c', kind: 'countdown', start: 'time', target }] }, null, { now: c.now, shownAt: shown }) };
    };
    let { c, set } = mk(at(10, 0), '10:30');
    assert.equal(set.values()['c.remaining'], 1800);
    c.set(at(10, 30));
    assert.equal(set.values()['c.done'], true);
    ({ c, set } = mk(at(23, 50), '00:10'));
    assert.equal(set.values()['c.remaining'], 1200); // tomorrow's 00:10
    c.set(new Date(2026, 5, 16, 0, 5).getTime());
    assert.equal(set.values()['c.remaining'], 300);
    assert.equal(set.values()['c.done'], false);
    ({ set } = mk(at(12, 0), '12:00'));
    assert.equal(set.values()['c.remaining'], 0); // exactly now counts as reached
    assert.equal(set.values()['c.done'], true);
    ({ set } = mk(at(12, 1), '12:00'));
    assert.equal(set.values()['c.remaining'], 23 * 3600 + 59 * 60);
    ({ set } = mk(at(12, 0), 'garbage'));
    assert.equal(set.values()['c.done'], true);
    assert.equal(nextOccurrence(at(9, 0), 9, 0), at(9, 0));
});

test('countup', () => {
    const c = clockAt(5000);
    const set = run({ tools: [{ id: 'u', kind: 'countup' }] }, null, { now: c.now, shownAt: 5000 });
    assert.equal(set.values()['u.elapsed'], 0);
    c.tick(125_000);
    assert.equal(renderTemplate('{u.elapsed|mm:ss}', set.lookup), '02:05');
    c.set(0); // before shownAt (clock skew): never negative
    assert.equal(set.values()['u.elapsed'], 0);
});

test('clock formats', () => {
    const d = new Date(2026, 0, 2, 15, 7, 9);
    assert.equal(formatClock(d, '24h', false), '15:07');
    assert.equal(formatClock(d, '24h', true), '15:07:09');
    assert.equal(formatClock(d, '12h', false), '3:07 PM');
    assert.equal(formatClock(new Date(2026, 0, 2, 0, 5), '12h', true), '12:05:00 AM');
    assert.equal(formatClock(new Date(2026, 0, 2, 12, 0), '12h', false), '12:00 PM');
    const set = run({ tools: [{ id: 'k', kind: 'clock', format: '12h', seconds: true }] }, null, { now: () => d.getTime() });
    assert.equal(renderTemplate('{k.time}', set.values()), '3:07:09 PM');
    assert.match(renderTemplate('{k.date}', set.values()), /2/);
});

test('rotate cycles through the items, from shown', () => {
    const c = clockAt(0);
    const set = run({ tools: [{ id: 'r', kind: 'rotate', items: ['a', '', 'b', 'c'], every: 5 }] }, null, { now: c.now, shownAt: 0 });
    const at = (ms) => { c.set(ms); return set.values(); };
    assert.deepEqual([at(0)['r.item'], at(0)['r.index']], ['a', 1]);
    assert.deepEqual([at(4999)['r.item'], at(5000)['r.item'], at(10000)['r.item'], at(15000)['r.item']], ['a', 'b', 'c', 'a']);
    assert.equal(at(10000)['r.index'], 3);
    const empty = run({ tools: [{ id: 'r', kind: 'rotate', items: [] }] }, null, { now: c.now, shownAt: 0 });
    assert.deepEqual(empty.values(), { 'r.item': '', 'r.index': 0 });
});

test('random never repeats the previous item, is stable within a slot, and uses the rng', () => {
    const c = clockAt(0);
    let seed = 7;
    const rng = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
    const set = run({ tools: [{ id: 'q', kind: 'random', items: ['a', 'b', 'c'], every: 2 }] }, null, { now: c.now, shownAt: 0, rng });
    const seen = [];
    for (let slot = 0; slot < 200; slot++) {
        c.set(slot * 2000);
        const v = set.values()['q.item'];
        assert.equal(set.values()['q.item'], v);
        seen.push(v);
    }
    for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
    assert.deepEqual([...new Set(seen)].sort(), ['a', 'b', 'c']);
    c.set(1_000_000_000); // a long gap does not hang and still gives an item
    assert.ok(['a', 'b', 'c'].includes(set.values()['q.item'] as string));
    const one = run({ tools: [{ id: 'q', kind: 'random', items: ['x'] }] }, null, { now: c.now, shownAt: 0 });
    assert.equal(one.values()['q.item'], 'x');
    assert.equal(run({ tools: [{ id: 'q', kind: 'random' }] }, null, { now: c.now, shownAt: 0 }).values()['q.item'], '');
});

test('counter: value from state, actions, no ticking', () => {
    const mod = getTool('counter');
    const d = normalizeDesign({ tools: [{ id: 'n', kind: 'counter', start: 5, step: 2 }] });
    const cfg = resolveToolConfig(mod, d.tools[0], () => undefined);
    assert.equal(createToolset(d, { content: {} }).values()['n.count'], 5);
    assert.equal(createToolset(d, { content: {}, toolState: { n: { count: 9 } } }).values()['n.count'], 9);
    assert.deepEqual(mod.act('inc', cfg, {}), { count: 7 });
    assert.deepEqual(mod.act('dec', cfg, { count: 7 }), { count: 5 });
    assert.deepEqual(mod.act('reset', cfg, { count: 7 }), {});
    assert.equal(createToolset(d, { content: {} }).needsTick, false);
    assert.equal(run({ tools: [{ id: 'k', kind: 'clock' }] }).needsTick, true);
});

test('unknown tool values and tools render empty; params still resolve', () => {
    const set = run({ params: [{ id: 'name', type: 'text', default: 'Al' }], tools: [{ id: 'k', kind: 'clock' }] }, null, { now: () => 0 });
    assert.equal(renderTemplate('{name}{k.nope}{zz.time}{k}', set.lookup), 'Al');
});

test('placeholder names include tool values; chips suggest mm:ss for durations', () => {
    const d = normalizeDesign({ params: [{ id: 'minutes', type: 'number' }], tools: [{ id: 'clock', kind: 'countdown' }] });
    assert.deepEqual(placeholderNames(d), ['minutes', 'clock.remaining', 'clock.done', 'clock.elapsed']);
    assert.equal(placeholderList(d).find((p) => p.name === 'clock.remaining').insert, 'clock.remaining|mm:ss');
});

test('choice params render their label; {id|value} gives the raw value', () => {
    const d = normalizeDesign({ params: [{ id: 'size', type: 'choice', options: [{ value: 'sm', label: 'Small' }, 'lg'], default: 'sm' }] });
    const lookup = templateLookup(d, { content: {} });
    assert.equal(renderTemplate('{size} / {size|value} / {size|upper}', lookup), 'Small / sm / SMALL');
});

test('renaming a field or tool rewrites its tokens', () => {
    assert.equal(renameTemplateToken('In {old|0} and {old.remaining|mm:ss} {older} {{old}}', 'old', 'new'), 'In {new|0} and {new.remaining|mm:ss} {older} {{old}}');
    assert.equal(renameTemplateToken('plain {{x}}', 'old', 'new'), 'plain {{x}}');
});

test('shownAt is recorded when a panel goes from hidden to shown, and only then', () => {
    const p = defaultPanel();
    assert.equal(p.shownAt, null);
    setDisplay(p, true, 1000);
    assert.deepEqual([p.display, p.shownAt], [true, 1000]);
    setDisplay(p, true, 2000); // already shown: unchanged
    assert.equal(p.shownAt, 1000);
    setDisplay(p, false, 3000);
    assert.deepEqual([p.display, p.shownAt], [false, 1000]);
    setDisplay(p, true, 4000);
    assert.equal(p.shownAt, 4000);
});

test('shownAt and toolState survive normalisation; imports start unshown', () => {
    const p = normalizePanel({ id: 'a', display: true, shownAt: 12345, toolState: { n: { count: 4 }, 'Bad': { count: 1 }, m: 'x' } });
    assert.equal(p.shownAt, 12345);
    assert.deepEqual(p.toolState, { n: { count: 4 } });
    assert.equal(normalizePanel({ shownAt: 'now' }).shownAt, null);
    assert.equal(normalizePanel({ shownAt: -5 }).shownAt, null);
    const state = normalizeState({ panels: [p] });
    assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(state))), state);
    assert.equal(parseImportAll(exportJson(state)).panels[0].shownAt, null);
    assert.deepEqual(normalizeToolState(null), {});
});

test('design files carry tools; older files import with none', () => {
    const design = normalizeDesign({ tools: [{ id: 'c', kind: 'countdown', duration: 90 }] });
    const parsed = parseDesignFile(exportDesignFile({ name: 'T', design, sampleContent: {} }));
    assert.deepEqual(parsed.design.tools, design.tools);
    assert.deepEqual(parseDesignFile(JSON.stringify({ format: 'obs-panels/design', version: 3, design: {} })).design.tools, []);
    const evil = parseDesignFile(JSON.stringify({ format: 'obs-panels/design', version: 4, design: { tools: [{ id: 'x', kind: 'shell', cmd: 'rm -rf /' }, { id: 'ok', kind: 'clock', format: '<script>' }] } }));
    assert.deepEqual(evil.design.tools, [{ id: 'ok', kind: 'clock', format: '24h', seconds: false, panelSettings: [] }]);
});
