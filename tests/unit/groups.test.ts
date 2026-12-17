import { test } from 'vitest';
import assert from 'node:assert/strict';
import { normalizeAttach } from '../../src/shared/design/normalizeAttach';
import { normalizeDesign } from '../../src/shared/design/normalizeDesign';
import { detachLayout } from '../../src/shared/design/detachLayout';
import { breakAttachCycles } from '../../src/shared/group/breakAttachCycles';
import { normalizeGroupEntry } from '../../src/shared/group/normalizeGroupEntry';
import { PRESET_GROUPS } from '../../src/shared/group/PRESET_GROUPS';
import { panelsFromGroup } from '../../src/shared/group/panelsFromGroup';
import { attachToPanel } from '../../src/shared/group/attachToPanel';
import { attachTarget } from '../../src/shared/group/attachTarget';
import { dependentsOf } from '../../src/shared/group/dependentsOf';
import { placeAttached } from '../../src/shared/layout/placeAttached';
import { resolveAttachLayout } from '../../src/shared/layout/resolveAttachLayout';
import type { AttachItem } from '../../src/shared/layout/AttachItem';
import { normalizeState } from '../../src/shared/model/normalizeState';
import { normalizePanel } from '../../src/shared/model/normalizePanel';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { emptyState } from '../../src/shared/model/emptyState';
import { exportJson } from '../../src/shared/model/exportJson';
import { parseImportAll } from '../../src/shared/model/parseImportAll';
import { readState } from '../../src/shared/sync/readState';
import { exportGroupFile } from '../../src/shared/designfile/exportGroupFile';
import { parseGroupFile } from '../../src/shared/designfile/parseGroupFile';
import { parseDesignFile } from '../../src/shared/designfile/parseDesignFile';
import { applyPreset } from '../../src/shared/presets/applyPreset';
import { addGroup } from '../../src/dock/mutations/addGroup';
import { duplicatePanel } from '../../src/dock/mutations/duplicatePanel';
import { toggleLive } from '../../src/dock/mutations/toggleLive';
import { removePanel } from '../../src/dock/mutations/removePanel';
import { groupLabels } from '../../src/dock/model/groupLabels';
import { ghostTargets } from '../../src/editor/snap/ghostTargets';
import { inferAttach } from '../../src/editor/snap/inferAttach';
import { computeSnap } from '../../src/editor/snap/computeSnap';

const news = PRESET_GROUPS[0];
const attach = (to: string, side = 'above', align = 'start', gap = 0) => ({ to, side, align, gap });

// ---- attach normalisation ----
test('attach: valid values stay, bad ones fall back, the gap is clamped to 1080 either way', () => {
    assert.deepEqual(normalizeAttach({ to: 'a', side: 'below', align: 'center', gap: -12.346 }), { to: 'a', side: 'below', align: 'center', gap: -12.35 });
    assert.deepEqual(normalizeAttach({ to: 'a', side: 'sideways', align: 'x', gap: 'wide' }), { to: 'a', side: 'above', align: 'start', gap: 0 });
    assert.equal(normalizeAttach({ to: 'a', gap: 99999 })!.gap, 1080);
    assert.equal(normalizeAttach({ to: 'a', gap: -99999 })!.gap, -1080);
    for (const bad of [null, 5, 'a', {}, { to: '' }, { to: 3 }]) assert.equal(normalizeAttach(bad), null);
});

test('attach lives in design.layout, survives normalising, and is absent by default', () => {
    const d = normalizeDesign({ layout: { attach: { to: 'ticker', side: 'above', gap: 16 } } });
    assert.deepEqual(d.layout.attach, { to: 'ticker', side: 'above', align: 'start', gap: 16 });
    assert.deepEqual(normalizeDesign(d), d);
    assert.equal('attach' in normalizeDesign({}).layout, false);
});

test('an attachment means nothing outside a group: panels and saved designs lose it', () => {
    const raw = { ...defaultPanel('classic'), design: normalizeDesign({ layout: { attach: attach('x') } }) };
    assert.equal(normalizePanel(raw).design.layout.attach, undefined);
    const grouped = normalizePanel({ ...raw, group: { instanceId: 'i', groupRef: { kind: 'custom', id: 'g' }, memberId: 'm' } });
    assert.deepEqual(grouped.design.layout.attach?.to, 'x');
});

// ---- cycles ----
const member = (memberId: string, to?: string) => ({ memberId, design: normalizeDesign(to ? { layout: { attach: attach(to) } } : {}) });
const attached = (m: { design: { layout: { attach?: { to: string } } } }) => m.design.layout.attach?.to;

test('cycles: a self attachment, a missing target and any loop are dropped; chains stay', () => {
    const chain = [member('a', 'b'), member('b', 'c'), member('c')];
    breakAttachCycles(chain);
    assert.deepEqual(chain.map(attached), ['b', 'c', undefined]);

    const odd = [member('a', 'a'), member('b', 'nobody')];
    breakAttachCycles(odd);
    assert.deepEqual(odd.map(attached), [undefined, undefined]);

    for (const size of [2, 3, 4]) {
        const ids = Array.from({ length: size }, (_, i) => 'm' + i);
        const ring = ids.map((id, i) => member(id, ids[(i + 1) % size]));
        breakAttachCycles(ring);
        // exactly one link of the ring is cut, so no loop is left
        assert.equal(ring.filter((m) => attached(m)).length, size - 1);
        const again = ring.map((m) => ({ memberId: m.memberId, design: structuredClone(m.design) }));
        breakAttachCycles(again);
        assert.deepEqual(again.map(attached), ring.map(attached));
    }
});

test('cycles are broken when groups and states are normalised', () => {
    const g = normalizeGroupEntry({ id: 'g', members: [{ memberId: 'a', design: { layout: { attach: attach('b') } } }, { memberId: 'b', design: { layout: { attach: attach('a') } } }] });
    assert.equal(g.members.filter((m) => m.design.layout.attach).length, 1);
    const mk = (id: string, memberId: string, to: string) => ({ ...defaultPanel('classic'), id, group: { instanceId: 'i', groupRef: { kind: 'custom', id: 'g' }, memberId }, design: normalizeDesign({ layout: { attach: attach(to) } }) });
    const s = normalizeState({ panels: [mk('p1', 'a', 'b'), mk('p2', 'b', 'a')] });
    assert.equal(s.panels.filter((p) => p.design.layout.attach).length, 1);
});

// ---- resolver maths ----
const own = { w: 100, h: 40 };
const target = { x: 200, y: 300, w: 400, h: 80 };
test('placeAttached: every side, every alignment', () => {
    const at = (side: string, align: string, gap = 0, natural = { x: 11, y: 22 }) => placeAttached(attach('t', side, align, gap) as never, target, own, natural);
    assert.deepEqual(at('above', 'start'), { x: 200, y: 260 });
    assert.deepEqual(at('above', 'center'), { x: 350, y: 260 });
    assert.deepEqual(at('above', 'end'), { x: 500, y: 260 });
    assert.deepEqual(at('above', 'none'), { x: 11, y: 260 });
    assert.deepEqual(at('below', 'start'), { x: 200, y: 380 });
    assert.deepEqual(at('below', 'end', 16), { x: 500, y: 396 });
    assert.deepEqual(at('left', 'start'), { x: 100, y: 300 });
    assert.deepEqual(at('left', 'center'), { x: 100, y: 320 });
    assert.deepEqual(at('left', 'end'), { x: 100, y: 340 });
    assert.deepEqual(at('left', 'none'), { x: 100, y: 22 });
    assert.deepEqual(at('right', 'start', 10), { x: 610, y: 300 });
    assert.deepEqual(at('right', 'center', -20), { x: 580, y: 320 });
});

const item = (id: string, key: string, a: ReturnType<typeof attach> | null, zero: { x: number; y: number }, size: { w: number; h: number }, offset = { x: 0, y: 0 }): AttachItem => ({ id, group: 'g', key, attach: a as never, zero, size, offset });

test('resolver: chains follow their targets, the gap is applied, and a taller target pushes the rest up', () => {
    const build = (tickerH: number) =>
        resolveAttachLayout([
            item('ticker', 'ticker', null, { x: 0, y: 1080 - tickerH }, { w: 1920, h: tickerH }),
            item('name', 'name', attach('ticker', 'above', 'start', 16), { x: 0, y: 0 }, { w: 600, h: 230 }),
            item('tag', 'tag', attach('name', 'above', 'start', 8), { x: 0, y: 0 }, { w: 300, h: 70 }),
        ]);
    const a = build(136);
    assert.deepEqual([a.get('name')!.x, a.get('name')!.y], [0, 944 - 16 - 230]);
    assert.equal(a.get('tag')!.y, 944 - 16 - 230 - 8 - 70);
    assert.equal(a.get('name')!.attached, true);
    const b = build(260);
    assert.equal(b.get('name')!.y, a.get('name')!.y - 124);
    assert.equal(b.get('tag')!.y, a.get('tag')!.y - 124);
    // the translate moves the panel from its zero-offset position
    assert.deepEqual(a.get('name')!.translate, { x: 0, y: a.get('name')!.y });
});

test('resolver: any frame width (the ticker spans the real width), unattached panels keep anchor and offset, bad targets are ignored', () => {
    const wide = resolveAttachLayout([
        item('ticker', 'ticker', null, { x: 0, y: 700 }, { w: 2560, h: 100 }),
        item('title', 'title', attach('ticker', 'above', 'end', 0), { x: 0, y: 0 }, { w: 500, h: 200 }),
        item('free', 'free', null, { x: 40, y: 50 }, { w: 10, h: 10 }, { x: 19, y: -54 }),
        item('lost', 'lost', attach('nobody'), { x: 5, y: 6 }, { w: 10, h: 10 }, { x: 1, y: 2 }),
        item('loop1', 'l1', attach('l2'), { x: 0, y: 0 }, { w: 10, h: 10 }),
        item('loop2', 'l2', attach('l1'), { x: 0, y: 0 }, { w: 10, h: 10 }),
    ]);
    assert.deepEqual([wide.get('title')!.x, wide.get('title')!.y], [2060, 500]);
    assert.deepEqual([wide.get('free')!.x, wide.get('free')!.y, wide.get('free')!.attached], [59, -4, false]);
    assert.deepEqual([wide.get('lost')!.x, wide.get('lost')!.y, wide.get('lost')!.attached], [6, 8, false]);
    assert.ok(wide.has('loop1') && wide.has('loop2')); // a loop does not hang the resolver
    // another group's member with the same key is not a target
    const other = resolveAttachLayout([{ ...item('t', 'ticker', null, { x: 0, y: 900 }, { w: 1, h: 100 }), group: 'other' }, item('n', 'n', attach('ticker'), { x: 3, y: 4 }, { w: 5, h: 5 })]);
    assert.equal(other.get('n')!.attached, false);
});

test('a hidden target is laid out like a shown one (the resolver only needs its box)', () => {
    // the view keeps a hidden panel laid out invisibly, so its box is there: same result as for a shown one
    const items = [item('t', 't', null, { x: 0, y: 900 }, { w: 1920, h: 180 }), item('d', 'd', attach('t', 'above', 'start', 0), { x: 0, y: 0 }, { w: 100, h: 100 })];
    assert.equal(resolveAttachLayout(items).get('d')!.y, 800);
});

test('detaching keeps the panel where it is', () => {
    const layout = { ...normalizeDesign({}).layout, attach: attach('ticker') as never };
    const out = detachLayout(layout, { x: 0, y: 700, w: 600, h: 230 });
    assert.equal(out.attach, undefined);
    // bottom-left anchor, 5% safe margin: the box top-left (0, 700) is offset from (96, 54 + ...)
    assert.equal(out.anchor, 'bottom-left');
    assert.equal(out.offsetX, 0 - 96);
    assert.equal(out.offsetY, 700 - (1080 - 54 - 230));
    assert.equal(detachLayout(layout, null).attach, undefined);
});

// ---- the preset group ----
test('News stack: ticker at the bottom, name above it (start, 16), tag above the name (start, 8) with a clock', () => {
    assert.deepEqual(news.members.map((m) => m.memberId), ['ticker', 'name', 'tag']);
    const [ticker, name, tag] = news.members;
    assert.equal(ticker.design.layout.kind, 'ticker');
    assert.equal(ticker.design.layout.width, 100);
    assert.deepEqual(name.design.layout.attach, { to: 'ticker', side: 'above', align: 'start', gap: 16 });
    assert.deepEqual(tag.design.layout.attach, { to: 'name', side: 'above', align: 'start', gap: 8 });
    assert.equal(tag.sampleContent!.title, 'LIVE · {clock.time}');
    assert.equal(tag.design.tools[0].kind, 'clock');
    assert.deepEqual(tag.design.tools[0].panelSettings, ['format']);
});

// ---- dock: add, duplicate, delete ----
function withNews() {
    const s = emptyState();
    addGroup(s, news, { kind: 'preset', id: news.id });
    return s;
}

test('adding a group adds hidden panels in member order, one instance, each knowing its member', () => {
    const s = withNews();
    assert.equal(s.panels.length, 3);
    assert.deepEqual(s.panels.map((p) => p.group!.memberId), ['ticker', 'name', 'tag']);
    assert.equal(new Set(s.panels.map((p) => p.group!.instanceId)).size, 1);
    assert.ok(s.panels.every((p) => !p.display && p.group!.groupRef.kind === 'preset'));
    assert.equal(attachTarget(s.panels, s.panels[1])!.id, s.panels[0].id);
    assert.deepEqual(dependentsOf(s.panels, s.panels[1]).map((p) => p.id), [s.panels[2].id]);
    assert.deepEqual(groupLabels(s, s.panels[1]), { group: 'News stack', attachedTo: s.panels[0].name, slot: null });
    assert.deepEqual(groupLabels(s, s.panels[0]), { group: 'News stack', attachedTo: null, slot: null });
    assert.equal(groupLabels(s, defaultPanel('classic')), null);
    // the state keeps all of it
    assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(s))).panels.map((p) => [p.group, p.design.layout.attach]), s.panels.map((p) => [p.group, p.design.layout.attach]));
});

test('duplicating a grouped panel leaves the group and keeps its visual position', () => {
    const s = withNews();
    const name = s.panels[1];
    const box = { x: 0, y: 698, w: 676, h: 230 };
    const id = duplicatePanel(s, name.id, new Map([[name.id, box]]))!;
    const copy = s.panels.find((p) => p.id === id)!;
    assert.equal(copy.group, undefined);
    assert.equal(copy.design.layout.attach, undefined);
    assert.equal(copy.design.layout.anchor, 'bottom-left');
    assert.equal(copy.design.layout.offsetX, 0 - 96);
    assert.equal(copy.design.layout.offsetY, 698 - (1080 - 54 - 230));
    assert.ok(name.group && name.design.layout.attach, 'the original is untouched');
    // a plain panel is copied as before
    const plain = defaultPanel('classic');
    s.panels.push(plain);
    assert.equal(s.panels[duplicatePanel(s, plain.id) ? s.panels.length - 1 : 0].group, undefined);
});

test('deleting a target turns its dependents absolute at their last position; their own dependents are untouched', () => {
    const s = withNews();
    const [ticker, name, tag] = s.panels;
    const boxes = new Map([[name.id, { x: 0, y: 698, w: 676, h: 230 }]]);
    removePanel(s, ticker.id, boxes);
    assert.equal(s.panels.length, 2);
    assert.equal(name.design.layout.attach, undefined);
    assert.equal(name.design.layout.offsetY, 698 - (1080 - 54 - 230));
    assert.ok(name.group, 'it stays in the group');
    assert.equal(tag.design.layout.attach!.to, 'name');
    // without measurements the attachment is just dropped
    const t = withNews();
    removePanel(t, t.panels[0].id);
    assert.equal(t.panels[0].design.layout.attach, undefined);
});

test('changing a grouped panel look keeps its attachment', () => {
    const s = withNews();
    const name = s.panels[1];
    applyPreset(name, 'glass');
    assert.deepEqual(name.design.layout.attach, { to: 'ticker', side: 'above', align: 'start', gap: 16 });
    assert.equal(name.design.presetId, 'glass');
});

test('attaching to a dock panel outside the group puts both into a new saved group', () => {
    const s = emptyState();
    const a = { ...defaultPanel('classic'), id: 'a', name: 'Title' };
    const b = { ...defaultPanel('ticker'), id: 'b', name: 'Bar' };
    s.panels.push(a, b);
    const design = normalizeDesign({ ...a.design, layout: { ...a.design.layout, attach: attach('panel:b', 'above', 'start', 12) } });
    a.design = attachToPanel(s, 'a', 'b', design);
    assert.equal(s.groups.length, 1);
    assert.deepEqual(s.groups[0].members.map((m) => m.memberId), ['m1', 'm2']);
    assert.equal(a.group!.instanceId, b.group!.instanceId);
    assert.equal(a.group!.groupRef.id, s.groups[0].id);
    assert.deepEqual(a.design.layout.attach, { to: 'm1', side: 'above', align: 'start', gap: 12 });
    assert.equal(attachTarget(s.panels, a)!.id, 'b');
    assert.deepEqual(s.groups[0].members[1].design.layout.attach, a.design.layout.attach);
    assert.equal(normalizeState(JSON.parse(JSON.stringify(s))).groups.length, 1);
});

// ---- files and state ----
test('group file round trip: version 5, members, attachments, cycles dropped, design files unaffected', () => {
    const text = exportGroupFile({ name: 'News stack', members: news.members });
    const raw = JSON.parse(text);
    assert.equal(raw.format, 'obs-panels/group');
    assert.equal(raw.version, 5);
    const parsed = parseGroupFile(text);
    assert.deepEqual(parsed.members, news.members);
    assert.equal(parsed.name, 'News stack');
    raw.members[0].design.layout.attach = { to: 'tag', side: 'above', gap: 0 }; // closes a loop: ticker > tag > name > ticker
    const loopy = parseGroupFile(JSON.stringify(raw));
    assert.equal(loopy.members.filter((m) => m.design.layout.attach).length, 2);
    assert.throws(() => parseGroupFile(JSON.stringify({ ...raw, version: 6 })), /newer/);
    assert.throws(() => parseGroupFile(JSON.stringify({ ...raw, members: [] })), /no members/);
    assert.throws(() => parseGroupFile('{"format":"obs-panels/design","version":4}'), /Not an OBS Panels group file/);
    assert.throws(() => parseDesignFile(text), /group file/);
    // a design file with a v3 header still imports
    assert.equal(parseDesignFile(JSON.stringify({ format: 'obs-panels/design', version: 3, name: 'x', design: {} })).name, 'x');
});

test('backup export and import keep groups together under new ids', () => {
    const s = withNews();
    s.groups.push(normalizeGroupEntry({ id: 'g1', name: 'Mine', members: news.members }));
    s.panels.forEach((p) => (p.group!.groupRef = { kind: 'custom', id: 'g1' }));
    const back = parseImportAll(exportJson(s));
    assert.equal(back.groups.length, 1);
    assert.notEqual(back.groups[0].id, 'g1');
    assert.equal(new Set(back.panels.map((p) => p.group!.instanceId)).size, 1);
    assert.notEqual(back.panels[0].group!.instanceId, s.panels[0].group!.instanceId);
    assert.ok(back.panels.every((p) => p.group!.groupRef.id === back.groups[0].id));
    assert.deepEqual(back.panels.map((p) => p.design.layout.attach?.to), ['ticker'].slice(1).concat(undefined as never, 'ticker', 'name').slice(1).length ? [undefined, 'ticker', 'name'] : []);
});

test('state keeps groups, writes schema 2 and carries fields this build does not know', () => {
    const s = readState({ schema: 1, rev: 3, panels: [], groups: [{ id: 'g', name: 'G', future: 7, members: [{ memberId: 'a', extra: 'keep', design: { layout: { future: 1 } } }] }], later: true });
    assert.equal(s.schema, 2);
    assert.equal((s.groups[0] as unknown as { future: number }).future, 7);
    assert.equal((s.groups[0].members[0] as unknown as { extra: string }).extra, 'keep');
    assert.equal((s.groups[0].members[0].design.layout as unknown as { future: number }).future, 1);
    assert.equal((s as unknown as { later: boolean }).later, true);
    // an attachment that normalising dropped does not come back
    const dropped = readState({ panels: [{ ...defaultPanel('classic'), design: { layout: { attach: attach('x') } } }] });
    assert.equal(dropped.panels[0].design.layout.attach, undefined);
    assert.equal(panelsFromGroup(news, { kind: 'preset', id: news.id }).length, 3);
});

// ---- snapping to ghosts and what a drop attaches ----
const ghost = { key: 'ticker', x: 0, y: 944, w: 1920, h: 136 };
test('inferAttach: opposite edges, the alignment from the lined-up edges, gap 0 unless held', () => {
    const box = (x: number, y: number, w = 600, h = 230) => ({ x, y, w, h });
    assert.deepEqual(inferAttach(box(0, 944 - 230), [ghost]), { to: 'ticker', side: 'above', align: 'start', gap: 0 });
    assert.deepEqual(inferAttach(box(660, 944 - 230), [ghost]), { to: 'ticker', side: 'above', align: 'center', gap: 0 });
    assert.deepEqual(inferAttach(box(1320, 944 - 230), [ghost]), { to: 'ticker', side: 'above', align: 'end', gap: 0 });
    assert.deepEqual(inferAttach(box(100, 944 - 230), [ghost]), { to: 'ticker', side: 'above', align: 'none', gap: 0 });
    assert.deepEqual(inferAttach(box(0, 1080 + 0), [{ ...ghost, y: 100, h: 100 }])?.side, undefined);
    assert.deepEqual(inferAttach(box(0, 200), [{ ...ghost, y: 100, h: 100 }]), { to: 'ticker', side: 'below', align: 'start', gap: 0 });
    assert.deepEqual(inferAttach(box(1320, 100, 600, 100), [{ key: 'side', x: 0, y: 100, w: 1320, h: 100 }]), { to: 'side', side: 'right', align: 'start', gap: 0 });
    // held at a gap: snapping there keeps that gap
    assert.deepEqual(inferAttach(box(0, 944 - 16 - 230), [ghost], { to: 'ticker', side: 'above', gap: 16 }), { to: 'ticker', side: 'above', align: 'start', gap: 16 });
    assert.equal(inferAttach(box(300, 300), [ghost]), null);
});

test('computeSnap snaps a dropped panel edge to the ghost lines and reports ghost guides', () => {
    const ghosts = ghostTargets([ghost]);
    // a 600x230 panel whose zero-offset position is (0, 0): dragging it so that its bottom is 5 px off the ghost top
    const r = computeSnap({ offset: { x: 3, y: 944 - 230 - 5 }, base: { x: 0, y: 0 }, size: { w: 600, h: 230 }, safe: { x: 96, y: 54 }, threshold: 8, ghosts });
    assert.equal(r.y, 944 - 230);
    assert.equal(r.x, 0);
    assert.ok(r.guides.some((g) => g.kind === 'ghost' && g.axis === 'y' && g.value === 944 && g.ghost === 'ticker'));
    assert.deepEqual(inferAttach({ x: r.x, y: r.y, w: 600, h: 230 }, [ghost]), { to: 'ticker', side: 'above', align: 'start', gap: 0 });
    // Shift is free: no snapping, no ghost guides
    const free = computeSnap({ offset: { x: 3, y: 944 - 230 - 5 }, base: { x: 0, y: 0 }, size: { w: 600, h: 230 }, safe: { x: 96, y: 54 }, threshold: 8, ghosts, shift: true });
    assert.equal(free.guides.length, 0);
    // the held gap adds a line of its own
    const held = ghostTargets([ghost], { to: 'ticker', side: 'above', gap: 16 });
    assert.ok(held.y.some((t) => t.value === 944 - 16));
});

test('resolver: a collapsed (hidden) target is skipped, what hangs from it hangs from its own target, chains collapse repeatedly', () => {
    const build = (nameOut: boolean, tagOut = false) =>
        resolveAttachLayout([
            item('ticker', 'ticker', null, { x: 0, y: 944 }, { w: 1920, h: 136 }),
            { ...item('name', 'name', attach('ticker', 'above', 'start', 16), { x: 0, y: 0 }, { w: 600, h: 230 }), collapsed: nameOut },
            { ...item('tag', 'tag', attach('name', 'above', 'start', 8), { x: 0, y: 0 }, { w: 300, h: 70 }), collapsed: tagOut },
        ]);
    assert.equal(build(false).get('tag')!.y, 944 - 16 - 230 - 8 - 70);
    // ticker live, Name hidden, Tag live: Tag sits 8 above the ticker
    assert.equal(build(true).get('tag')!.y, 944 - 8 - 70);
    const both = resolveAttachLayout([
        item('ticker', 'ticker', null, { x: 0, y: 944 }, { w: 1920, h: 136 }),
        { ...item('name', 'name', attach('ticker', 'above', 'start', 16), { x: 0, y: 0 }, { w: 600, h: 230 }), collapsed: true },
        { ...item('mid', 'mid', attach('name', 'above', 'start', 4), { x: 0, y: 0 }, { w: 10, h: 10 }), collapsed: true },
        item('tag', 'tag', attach('mid', 'above', 'start', 8), { x: 0, y: 0 }, { w: 300, h: 70 }),
    ]);
    assert.equal(both.get('tag')!.y, 944 - 8 - 70);
});

test('resolver: a hidden root counts as a zero box at its anchor edge', () => {
    const r = resolveAttachLayout([
        { ...item('ticker', 'ticker', null, { x: 0, y: 944 }, { w: 1920, h: 136 }), collapsed: true, anchor: 'bottom-left' },
        item('name', 'name', attach('ticker', 'above', 'start', 10), { x: 0, y: 0 }, { w: 600, h: 100 }),
    ]);
    assert.equal(r.get('name')!.y, 1080 - 10 - 100);
});

test('slots: members normalise a slot, panels copy it, and going live takes the other panels of that slot off air', () => {
    const pair = PRESET_GROUPS.find((g) => g.id === 'lower-thirds-pair')!;
    assert.deepEqual(pair.members.map((m) => m.slot), ['name', 'name']);
    assert.equal(PRESET_GROUPS.find((g) => g.id === 'news-stack')!.members.every((m) => m.slot === undefined), true);
    const s = emptyState();
    addGroup(s, pair, { kind: 'preset', id: 'lower-thirds-pair' });
    assert.deepEqual(s.panels.map((p) => p.group!.slot), ['name', 'name']);
    assert.equal(groupLabels(s, s.panels[0])!.slot, 'name');
    toggleLive(s, s.panels[0].id);
    assert.deepEqual(s.panels.map((p) => p.display), [true, false]);
    toggleLive(s, s.panels[1].id);
    assert.deepEqual(s.panels.map((p) => p.display), [false, true]);
    // other instances are untouched
    addGroup(s, pair, { kind: 'preset', id: 'lower-thirds-pair' });
    toggleLive(s, s.panels[2].id);
    assert.deepEqual(s.panels.map((p) => p.display), [false, true, true, false]);
    const n = normalizeGroupEntry({ id: 'x', name: 'x', members: [{ memberId: 'a', name: 'A', design: {}, slot: '  ' + 'z'.repeat(60) }, { memberId: 'b', name: 'B', design: {}, slot: '  ' }] });
    assert.equal(n!.members[0].slot!.length, 40);
    assert.equal('slot' in n!.members[1], false);
});
