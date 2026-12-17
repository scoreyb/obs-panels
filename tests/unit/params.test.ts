import { test } from 'vitest';
import assert from 'node:assert/strict';
import { MAX_PARAMS } from '../../src/shared/params/MAX_PARAMS';
import { applyDesign } from '../../src/shared/presets/applyDesign';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { exportDesignFile } from '../../src/shared/designfile/exportDesignFile';
import { exportJson } from '../../src/shared/model/exportJson';
import { formatDuration } from '../../src/shared/params/formatDuration';
import { normalizeContent } from '../../src/shared/model/normalizeContent';
import { normalizeContentFor } from '../../src/shared/model/normalizeContentFor';
import { normalizeDesign } from '../../src/shared/design/normalizeDesign';
import { normalizePanel } from '../../src/shared/model/normalizePanel';
import { normalizeParam } from '../../src/shared/params/normalizeParam';
import { normalizeParamValue } from '../../src/shared/params/normalizeParamValue';
import { normalizeParams } from '../../src/shared/params/normalizeParams';
import { normalizeState } from '../../src/shared/model/normalizeState';
import { panelFromDesign } from '../../src/shared/model/panelFromDesign';
import { paramValues } from '../../src/shared/params/paramValues';
import { parseDesignFile } from '../../src/shared/designfile/parseDesignFile';
import { parseDuration } from '../../src/shared/params/parseDuration';
import { parseImportAll } from '../../src/shared/model/parseImportAll';
import { placeholderNames } from '../../src/tools/placeholderNames';
import { pruneParamValues } from '../../src/shared/params/pruneParamValues';
import { renderTemplate } from '../../src/shared/template/renderTemplate';
import { templateLookup } from '../../src/shared/params/templateLookup';

test('parseDuration reads the accepted forms', () => {
    const cases = { '90': 90, '90s': 90, '10m': 600, '1h30m': 5400, '1h 30m 5s': 5405, '1.5m': 90, '5:00': 300, '90:00': 5400, '1:05:00': 3900, '0:30': 30, ' 2M ': 120, '2min': 120, '45sec': 45 };
    for (const [input, secs] of Object.entries(cases)) assert.equal(parseDuration(input), secs, input);
    assert.equal(parseDuration(42), 42);
    for (const bad of ['', 'abc', '1:75', '1:2:99', '-5', '10x', 'm', '1h h', null, undefined, {}, -1, NaN, '1:2:3:4']) assert.equal(parseDuration(bad), null, String(bad));
});

test('formatDuration is readable by parseDuration', () => {
    assert.equal(formatDuration(0), '0s');
    assert.equal(formatDuration(45), '45s');
    assert.equal(formatDuration(600), '10m');
    assert.equal(formatDuration(5400), '1h30m');
    assert.equal(formatDuration(3661), '1h1m1s');
    for (const n of [0, 1, 59, 60, 61, 3600, 7325]) assert.equal(parseDuration(formatDuration(n)), n);
});

test('normalizeParams validates ids, uniqueness, count and unknown types', () => {
    const ok = { id: 'a', type: 'text' };
    const list = normalizeParams([ok, { ...ok }, { id: 'A', type: 'text' }, { id: '1x', type: 'text' }, { id: 'has space', type: 'text' }, { id: 'x'.repeat(33), type: 'text' }, { id: 'b', type: 'video' }, null, 'str', { id: 'c_2', type: 'toggle' }]);
    assert.deepEqual(list.map((p) => p.id), ['a', 'c_2']);
    assert.equal(normalizeParams('nope').length, 0);
    const many = Array.from({ length: 40 }, (_, i) => ({ id: 'p' + i, type: 'text' }));
    assert.equal(normalizeParams(many).length, MAX_PARAMS);
});

test('labels are trimmed, capped at 60 and fall back to the id', () => {
    assert.equal(normalizeParam({ id: 'a', type: 'text', label: '  Hi  ' }).label, 'Hi');
    assert.equal(normalizeParam({ id: 'a', type: 'text', label: 'x'.repeat(100) }).label.length, 60);
    assert.equal(normalizeParam({ id: 'abc', type: 'text', label: '   ' }).label, 'abc');
    assert.equal(normalizeParam({ id: 'abc', type: 'text', label: 5 }).label, 'abc');
});

test('text, number, toggle, list and colour definitions', () => {
    assert.equal(normalizeParam({ id: 'a', type: 'text', default: 5 }).default, '');
    assert.equal((normalizeParam({ id: 'a', type: 'text', default: 'x'.repeat(900) }).default as string).length, 500);
    const n = normalizeParam({ id: 'n', type: 'number', min: 1, max: 10, default: 99, step: 0, unit: 'minutes and more' });
    assert.deepEqual([n.min, n.max, n.default, n.step, n.unit], [1, 10, 10, 0.001, 'minutes and'.slice(0, 12)]);
    const inv = normalizeParam({ id: 'n', type: 'number', min: 50, max: 10 });
    assert.ok(inv.max >= inv.min && (inv.default as number) >= inv.min && (inv.default as number) <= inv.max);
    assert.equal(normalizeParam({ id: 't', type: 'toggle', default: 'yes' }).default, false);
    assert.equal(normalizeParam({ id: 't', type: 'toggle', default: true }).default, true);
    assert.deepEqual(normalizeParam({ id: 'l', type: 'list', default: ['a', 3, 'b'] }).default, ['a', 'b']);
    assert.equal((normalizeParam({ id: 'l', type: 'list', default: Array.from({ length: 80 }, () => 'x') }).default as string[]).length, 50);
    assert.equal(normalizeParam({ id: 'c', type: 'colour', default: 'javascript:1' }).default, '#ffffff');
    assert.equal(normalizeParam({ id: 'c', type: 'colour', default: '#abc' }).default, '#abc');
    assert.equal(normalizeParam({ id: 'a', type: 'text', help: ' tip ' }).help, 'tip');
    assert.equal('help' in normalizeParam({ id: 'a', type: 'text' }), false);
});

test('duration definitions accept text defaults and clamp', () => {
    assert.equal(normalizeParam({ id: 'd', type: 'duration', default: '10m' }).default, 600);
    assert.equal(normalizeParam({ id: 'd', type: 'duration', default: 'junk' }).default, 0);
    const d = normalizeParam({ id: 'd', type: 'duration', default: 5000, max: 60 });
    assert.equal(d.default, 60);
    assert.equal(normalizeParam({ id: 'd', type: 'duration', default: -4 }).default, 0);
});

test('choice options: strings or objects, unique, default must exist', () => {
    const p = normalizeParam({ id: 'c', type: 'choice', options: ['a', { value: 'b', label: 'Bee' }, { value: 'a' }, '', { value: 3 }, 7, null], default: 'zzz' });
    assert.deepEqual(p.options, [{ value: 'a', label: 'a' }, { value: 'b', label: 'Bee' }, { value: '3', label: '3' }]);
    assert.equal(p.default, 'a');
    assert.equal(normalizeParam({ id: 'c', type: 'choice', options: ['a', 'b'], default: 'b' }).default, 'b');
    assert.equal(normalizeParam({ id: 'c', type: 'choice', options: [] }), null);
    assert.equal(normalizeParam({ id: 'c', type: 'choice' }), null);
    assert.equal(normalizeParam({ id: 'c', type: 'choice', options: Array.from({ length: 80 }, (_, i) => 'o' + i) }).options.length, 30);
});

test('normalizing a normalised list changes nothing', () => {
    const list = normalizeParams([{ id: 'm', label: 'Minutes', type: 'number', default: 5, min: 1, max: 60, unit: 'min' }, { id: 'c', type: 'choice', options: ['a', 'b'] }, { id: 'd', type: 'duration', default: '1h' }, { id: 'k', type: 'colour', default: '#ff0000' }, { id: 'l', type: 'list', default: ['x'] }]);
    assert.deepEqual(normalizeParams(list), list);
});

test('normalizeParamValue per type', () => {
    const P = (o) => normalizeParam({ id: 'p', ...o });
    const num = P({ type: 'number', min: 0, max: 10, default: 3 });
    assert.equal(normalizeParamValue(num, 7), 7);
    assert.equal(normalizeParamValue(num, '8'), 8);
    assert.equal(normalizeParamValue(num, 99), 10);
    assert.equal(normalizeParamValue(num, -4), 0);
    for (const bad of ['', 'x', NaN, null, undefined, {}, true]) assert.equal(normalizeParamValue(num, bad), 3);
    const dur = P({ type: 'duration', default: 60, max: 3600 });
    assert.equal(normalizeParamValue(dur, '10m'), 600);
    assert.equal(normalizeParamValue(dur, 90), 90);
    assert.equal(normalizeParamValue(dur, '2h'), 3600);
    assert.equal(normalizeParamValue(dur, 'nope'), 60);
    const choice = P({ type: 'choice', options: ['a', 'b'], default: 'b' });
    assert.equal(normalizeParamValue(choice, 'a'), 'a');
    assert.equal(normalizeParamValue(choice, 'c'), 'b');
    const tog = P({ type: 'toggle', default: true });
    assert.equal(normalizeParamValue(tog, false), false);
    assert.equal(normalizeParamValue(tog, 'false'), true);
    const list = P({ type: 'list', default: ['d'] });
    assert.deepEqual(normalizeParamValue(list, ['a', 1, 'b']), ['a', 'b']);
    assert.deepEqual(normalizeParamValue(list, 'a'), ['d']);
    const text = P({ type: 'text', default: 'hi' });
    assert.equal(normalizeParamValue(text, 'yo'), 'yo');
    assert.equal(normalizeParamValue(text, 12), '12');
    assert.equal(normalizeParamValue(text, null), 'hi');
    const col = P({ type: 'colour', default: '#111111' });
    assert.equal(normalizeParamValue(col, '#fff'), '#fff');
    assert.equal(normalizeParamValue(col, 'url(x)'), '#111111');
});

const design = () => normalizeDesign({ params: [{ id: 'minutes', label: 'Minutes', type: 'number', default: 10, min: 1, max: 60 }, { id: 'name', type: 'text', default: 'Alex' }, { id: 'when', type: 'duration', default: 300 }] });

test('paramValues merges defaults with the panel values', () => {
    const d = design();
    assert.deepEqual(paramValues(d, { content: {} }), { minutes: 10, name: 'Alex', when: 300 });
    assert.deepEqual(paramValues(d, { content: { params: { minutes: 25, name: 'Sam' } } }), { minutes: 25, name: 'Sam', when: 300 });
    assert.deepEqual(paramValues(d, { content: { params: { minutes: 9999, name: 5, ghost: 1 } } }), { minutes: 60, name: '5', when: 300 });
    assert.deepEqual(paramValues(d, null), { minutes: 10, name: 'Alex', when: 300 });
    assert.deepEqual(paramValues({}, { content: { params: { a: 1 } } }), {});
    assert.deepEqual(placeholderNames(d), ['minutes', 'name', 'when']);
});

test('the template lookup shows durations as mm:ss and ignores undeclared names', () => {
    const d = design();
    const panel = { content: { params: { minutes: 25 } } };
    assert.equal(renderTemplate('Begins in {minutes} minutes, {name}, {when} / {when|m}m {ghost}{constructor}', templateLookup(d, panel)), 'Begins in 25 minutes, Alex, 05:00 / 5m ');
});

test('content.params is kept generic by normalizeContent and typed by the design', () => {
    const c = normalizeContent({ params: { minutes: 5, 'Bad Id': 1, x: { nested: 1 }, ok: 'y', arr: ['a', 2], b: true, nan: NaN } });
    assert.deepEqual(c.params, { minutes: 5, ok: 'y', arr: ['a'], b: true });
    assert.deepEqual(normalizeContent({}).params, {});
    assert.deepEqual(normalizeContent({ params: 'x' }).params, {});
    const typed = normalizeContentFor(design(), { params: { minutes: 500, name: 'Sam', stale: 'gone' } });
    assert.deepEqual(typed.params, { minutes: 60, name: 'Sam' });
    assert.deepEqual(pruneParamValues([], { a: 1 }), {});
});

test('design.params survives normalisation, panels, state and library round-trips', () => {
    const d = design();
    assert.deepEqual(normalizeDesign(d), d);
    assert.deepEqual(normalizeDesign({}).params, []);
    const panel = normalizePanel({ id: 'a', design: d, content: { title: 'Begins in {minutes} minutes', params: { minutes: 25, stale: 1 } } });
    assert.deepEqual(panel.design.params, d.params);
    assert.deepEqual(panel.content.params, { minutes: 25 });
    const state = normalizeState({ panels: [panel], designs: [{ id: 'x', name: 'T', design: d, sampleContent: { title: 'Begins in {minutes}', params: { minutes: 7 } } }] });
    assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(state))), state);
    assert.deepEqual(state.designs[0].sampleContent.params, { minutes: 7 });
    const back = parseImportAll(exportJson(state));
    assert.deepEqual(back.panels[0].design.params, d.params);
    assert.deepEqual(back.panels[0].content.params, { minutes: 25 });
    assert.deepEqual(back.designs[0].sampleContent.params, { minutes: 7 });
    assert.deepEqual(defaultPanel().content.params, {});
});

test('a panel from a saved design starts with the design sample values', () => {
    const entry = normalizeState({ designs: [{ id: 'x', name: 'T', design: design(), sampleContent: { title: '{minutes}', params: { minutes: 7 } } }] }).designs[0];
    const p = panelFromDesign(entry);
    assert.deepEqual(p.design.params, entry.design.params);
    assert.equal(p.content.params.minutes, 7);
});

test('switching a panel to another design keeps its values for fields with the same name', () => {
    const panel = { content: { title: 'x', params: { minutes: 30 } }, design: {} };
    applyDesign(panel as any, design(), { title: 'Sample', params: { minutes: 7, name: 'Zed' } });
    assert.deepEqual(panel.content.params, { minutes: 30, name: 'Zed' });
    assert.equal(panel.content.title, 'x');
});

test('design file: params round-trip, version 4 is written, version 3 still imports', () => {
    const d = design();
    const text = exportDesignFile({ name: 'Countdown', design: d, sampleContent: normalizeContent({ title: 'Begins in {minutes} minutes', params: { minutes: 12 } }) });
    assert.equal(JSON.parse(text).version, 4);
    const parsed = parseDesignFile(text);
    assert.deepEqual(parsed.design.params, d.params);
    assert.deepEqual(parsed.sampleContent.params, { minutes: 12 });
    const v3 = parseDesignFile(JSON.stringify({ format: 'obs-panels/design', version: 3, name: 'Old', design: { layout: { anchor: 'top-left' } }, sampleContent: { title: 'Hi' } }));
    assert.equal(v3.design.layout.anchor, 'top-left');
    assert.deepEqual(v3.design.params, []);
    assert.deepEqual(v3.sampleContent.params, {});
    assert.throws(() => parseDesignFile(JSON.stringify({ format: 'obs-panels/design', version: 5, design: {} })), /newer/);
});

test('hostile params in a file are sanitised', () => {
    const evil = JSON.stringify({ format: 'obs-panels/design', version: 4, design: { params: [{ id: '__proto__', type: 'text' }, { id: 'ok', type: 'colour', default: 'expression(alert(1))', label: '<img onerror=x>' }, { id: 'c', type: 'choice', options: [{ value: '<b>', label: 'x'.repeat(200) }] }] }, sampleContent: { params: { ok: '<script>', constructor: 1 } } });
    const p = parseDesignFile(evil);
    assert.deepEqual(p.design.params.map((x) => x.id), ['ok', 'c']);
    assert.equal(p.design.params[0].default, '#ffffff');
    assert.equal(p.design.params[1].options[0].label.length, 60);
    assert.deepEqual(p.sampleContent.params, { ok: '#ffffff' });
});
