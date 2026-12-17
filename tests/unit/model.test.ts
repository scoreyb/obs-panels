import { test } from 'vitest';
import assert from 'node:assert/strict';
import { BASE_DESIGN } from '../../src/shared/design/BASE_DESIGN';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { effectiveMaxHeight } from '../../src/shared/design/effectiveMaxHeight';
import { exportJson } from '../../src/shared/model/exportJson';
import { migrateV2 } from '../../src/shared/model/migrateV2';
import { nextRev } from '../../src/shared/model/nextRev';
import { normalizeDesign } from '../../src/shared/design/normalizeDesign';
import { normalizePanel } from '../../src/shared/model/normalizePanel';
import { normalizeState } from '../../src/shared/model/normalizeState';
import { parseImport } from '../../src/shared/model/parseImport';
import { resolveOverflow } from '../../src/shared/design/resolveOverflow';
import { withAlpha } from '../../src/shared/design/withAlpha';

test('normalizePanel fills defaults and drops junk', () => {
    const p = normalizePanel({ id: 'a', bogus: 1, content: { title: 'Hi', body: 5 }, design: { layout: { anchor: 'nowhere' } } });
    assert.equal(p.id, 'a');
    assert.equal(p.content.title, 'Hi');
    assert.equal(p.content.body, '');
    assert.equal(p.design.layout.anchor, BASE_DESIGN.layout.anchor);
    assert.equal('bogus' in p, false);
    assert.equal(p.display, false);
});

test('normalizeDesign validates enums and clamps numbers', () => {
    const d = normalizeDesign({
        layout: { kind: 'weird', anchor: 'top-right', width: 500, safeMargin: -3, offsetX: 99999, align: 'justify' },
        shape: { radius: 4000, corners: [1, 2, 'x', 4], border: { width: -1, sides: 'top', colour: 'url(javascript:1)' } },
        background: { type: 'video', opacity: 150, angle: -20, image: 'javascript:alert(1)' },
        type: { titleFont: 'comic', titleSize: 0, titleColour: 'red', letterSpacing: 9 },
        animation: { in: 'spin', out: 'mirror', duration: 99999, easing: 'bounce', stagger: -5 },
    });
    assert.equal(d.layout.kind, 'box');
    assert.equal(d.layout.anchor, 'top-right');
    assert.equal(d.layout.width, 100);
    assert.equal(d.layout.safeMargin, 0);
    assert.equal(d.layout.offsetX, 1920);
    assert.equal(d.layout.align, 'left');
    assert.equal(d.shape.radius, 540);
    assert.equal(d.shape.corners, null);
    assert.equal(d.shape.border.width, 0);
    assert.equal(d.shape.border.sides, BASE_DESIGN.shape.border.sides);
    assert.equal(d.shape.border.colour, BASE_DESIGN.shape.border.colour);
    assert.equal(d.background.type, 'solid');
    assert.equal(d.background.opacity, 100);
    assert.equal(d.background.angle, 0);
    assert.equal(d.background.image, '');
    assert.equal(d.type.titleFont, 'grotesk');
    assert.equal(d.type.titleSize, 8);
    assert.equal(d.type.titleColour, 'red');
    assert.equal(d.type.letterSpacing, 0.5);
    assert.equal(d.animation.in, 'slide');
    assert.equal(d.animation.out, 'mirror');
    assert.equal(d.animation.duration, 5000);
    assert.equal(d.animation.easing, 'expo-out');
    assert.equal(d.animation.stagger, 0);
});

test('width accepts auto or a percentage, corners accept four numbers', () => {
    assert.equal(normalizeDesign({ layout: { width: 'auto' } }).layout.width, 'auto');
    assert.equal(normalizeDesign({ layout: { width: 40 } }).layout.width, 40);
    assert.deepEqual(normalizeDesign({ shape: { corners: [0, 10, 700, 4] } }).shape.corners, [0, 10, 540, 4]);
});

test('normalisation is idempotent', () => {
    const once = normalizeDesign({ layout: { width: 33.5 }, background: { type: 'gradient' } });
    assert.deepEqual(normalizeDesign(once), once);
});

test('normalizeState removes duplicate ids and survives garbage', () => {
    assert.deepEqual(normalizeState('nope').panels, []);
    const s = normalizeState({ rev: 5, panels: [{ id: 'x' }, { id: 'x' }, { id: 'y' }] });
    assert.deepEqual(s.panels.map((p) => p.id), ['x', 'y']);
    assert.equal(s.rev, 5);
});

test('defaultPanel uses the Classic look', () => {
    const p = defaultPanel();
    assert.equal(p.design.background.colour, '#ffffff');
    assert.equal(p.design.shape.border.width, 20);
    assert.equal(p.design.shape.border.sides, 'left');
    assert.equal(p.design.shape.border.colour, '#f5b947');
    assert.deepEqual(normalizePanel(p), p);
});

test('export then import round-trips with fresh ids and hidden panels', () => {
    const original = { rev: 1, cue: 0, panels: [{ ...defaultPanel('ticker'), display: true }, defaultPanel('texture')] };
    const imported = parseImport(exportJson(original));
    assert.equal(imported.length, 2);
    assert.notEqual(imported[0].id, original.panels[0].id);
    assert.equal(imported[0].display, false);
    assert.deepEqual(imported[0].content, original.panels[0].content);
    assert.deepEqual(imported.map((p) => p.design), original.panels.map((p) => p.design));
});

test('parseImport rejects documents without panels', () => {
    assert.throws(() => parseImport('{"a":1}'));
    assert.throws(() => parseImport('not json'));
});

test('nextRev is strictly increasing', () => {
    const far = Date.now() + 100000;
    assert.equal(nextRev(far), far + 1);
});

test('withAlpha applies opacity to hex colours', () => {
    assert.equal(withAlpha('#ff0000', 50), 'rgba(255, 0, 0, 0.5)');
    assert.equal(withAlpha('#f00', 100), '#f00');
});

// ---- v2 migration ----

const v2Panel = () => ({
    id: 'old1',
    kind: 'lower-third',
    display: true,
    position: 'top-right',
    layout: { width: 'fixed', widthPx: 960 },
    margins: { top: 30, right: 70, bottom: 50, left: 50 },
    style: { background: '#112233', opacity: 70, border: { colour: '#00ff00', weight: 0 }, padding: 20, radius: 12 },
    content: {
        logo: { display: true, source: 'data:image/png;base64,AAAA' },
        divider: { display: true, background: '#ff0000' },
        title: { display: true, text: 'Old title', colour: '#eeeeee', size: 52 },
        subtitle: { display: true, text: 'Old subtitle', colour: '#cccccc', size: 26 },
        body: { text: 'x', colour: '#ffffff', size: 28 },
        list: { items: ['a'], colour: '#ffffff', size: 28 },
        image: { source: '', width: 400 },
    },
    animation: { in: 'zoom', out: 'fade', duration: 700 },
    autoHide: 9,
});

test('v2 lower third migrates onto the new model', () => {
    const p = normalizePanel(v2Panel());
    assert.equal(p.id, 'old1');
    assert.equal(p.display, true);
    assert.equal(p.autoHide, 9);
    assert.equal(p.content.title, 'Old title');
    assert.equal(p.content.subtitle, 'Old subtitle');
    assert.equal(p.content.logo, 'data:image/png;base64,AAAA');
    assert.equal(p.design.layout.anchor, 'top-right');
    assert.equal(p.design.layout.safeMargin, 0);
    assert.equal(p.design.layout.offsetX, -70);
    assert.equal(p.design.layout.offsetY, 30);
    assert.equal(p.design.layout.width, 50);
    assert.equal(p.design.layout.paddingX, 20);
    assert.equal(p.design.background.colour, '#112233');
    assert.equal(p.design.background.opacity, 70);
    assert.equal(p.design.shape.radius, 12);
    assert.deepEqual(p.design.shape.border, { width: 5, colour: '#ff0000', sides: 'left' });
    assert.equal(p.design.type.titleSize, 52);
    assert.equal(p.design.type.titleColour, '#eeeeee');
    assert.equal(p.design.type.subtitleSize, 26);
    assert.equal(p.design.animation.in, 'zoom');
    assert.equal(p.design.animation.out, 'fade');
    assert.equal(p.design.animation.duration, 700);
    assert.equal('kind' in p, false);
    assert.deepEqual(normalizePanel(p), p);
});

test('v2 border weight wins over the divider, bullets and image kinds keep their content', () => {
    const b = v2Panel();
    b.kind = 'bullets';
    b.style.border.weight = 4;
    b.content.list.items = ['one', 'two'];
    const p = normalizePanel(b);
    assert.deepEqual(p.design.shape.border, { width: 4, colour: '#00ff00', sides: 'all' });
    assert.deepEqual(p.content.items, ['one', 'two']);
    assert.equal(p.content.subtitle, '');

    const i = v2Panel();
    i.kind = 'image';
    i.content.image = { source: 'https://example.com/a.png', width: 300 };
    const q = normalizePanel(i);
    assert.equal(q.content.image, 'https://example.com/a.png');
    assert.equal(q.content.imageWidth, 300);
    assert.equal(q.design.background.opacity, 0);
    assert.equal(q.design.shape.shadow, false);
});

test('a whole v2 state document loads', () => {
    const s = normalizeState({ rev: 7, cue: 1, panels: [v2Panel(), { ...v2Panel(), id: 'old2', position: 'center', layout: { width: 'wide' } }] });
    assert.equal(s.panels.length, 2);
    assert.equal(s.panels[1].design.layout.anchor, 'center');
    assert.equal(s.panels[1].design.layout.offsetX, 0);
});

test('panels get a derived name unless one is set; presetId is tracked', () => {
    const p = defaultPanel('ribbon');
    assert.equal(p.design.presetId, 'ribbon');
    assert.equal(p.name, 'Ribbon · Sam Okafor');
    assert.equal(normalizePanel({ id: 'a', name: '  Host  ' }).name, 'Host');
    const legacy = normalizePanel(v2Panel());
    assert.equal(legacy.design.presetId, null);
    assert.equal(legacy.name, 'Custom · Old title');
    assert.equal(normalizeDesign({ presetId: 'Bad Id!' }).presetId, null);
    const q = normalizePanel({ ...p, name: '' });
    assert.equal(q.name, p.name);
});

test('overflow settings are normalised', async () => {
    const d = normalizeDesign({});
    assert.equal(d.layout.overflow, 'auto');
    assert.equal(d.layout.minScale, 0.6);
    assert.equal(d.layout.scrollSpeed, 60);
    const bad = normalizeDesign({ layout: { overflow: 'explode', minScale: 0.1, scrollSpeed: 9999 } });
    assert.equal(bad.layout.overflow, 'auto');
    assert.equal(bad.layout.minScale, 0.4);
    assert.equal(bad.layout.scrollSpeed, 300);
    assert.equal(normalizeDesign({ layout: { minScale: 5, scrollSpeed: 1, overflow: 'scroll' } }).layout.minScale, 1);
    assert.equal(normalizeDesign({ layout: { scrollSpeed: 1 } }).layout.scrollSpeed, 10);
    assert.equal(normalizeDesign({ layout: { minScale: 'x' } }).layout.minScale, 0.6);
    assert.equal(BASE_DESIGN.layout.overflow, 'auto');
});

test('maxHeight is normalised and the effective limit follows the height', async () => {
    assert.equal(normalizeDesign({}).layout.maxHeight, 0);
    assert.equal(normalizeDesign({ layout: { maxHeight: 5000 } }).layout.maxHeight, 1080);
    assert.equal(normalizeDesign({ layout: { maxHeight: -3 } }).layout.maxHeight, 0);
    assert.equal(effectiveMaxHeight({ height: 192, maxHeight: 0 }), 384);
    assert.equal(effectiveMaxHeight({ height: 192, maxHeight: 300 }), 300);
    assert.equal(effectiveMaxHeight({ height: 0, maxHeight: 0 }), Infinity);
    assert.equal(effectiveMaxHeight({ height: 0, maxHeight: 500 }), 500);
});

test('auto overflow resolves by background', async () => {
    const mk = (bg, layout = {}, shape = {}) => normalizeDesign({ background: { type: bg }, layout, shape });
    for (const t of ['solid', 'gradient', 'glass']) assert.equal(resolveOverflow(mk(t)), 'grow');
    // artwork that stretches is shrunk to fit; images cover by default and so can grow
    for (const t of ['svg', 'animated-svg']) assert.equal(resolveOverflow(mk(t)), 'shrink');
    for (const t of ['image', 'gif']) assert.equal(resolveOverflow(mk(t)), 'grow');
    const fit = (type, f) => normalizeDesign({ background: { type, fit: f } });
    assert.equal(resolveOverflow(fit('svg', 'slice')), 'grow');
    assert.equal(resolveOverflow(fit('svg', 'cover')), 'grow');
    assert.equal(resolveOverflow(fit('svg', 'contain')), 'shrink');
    assert.equal(resolveOverflow(fit('image', 'stretch')), 'shrink');
    assert.equal(resolveOverflow(fit('image', 'slice')), 'grow');
    assert.equal(resolveOverflow(mk('svg', {}, { clip: 'ribbon' })), 'grow');
    assert.equal(resolveOverflow(mk('svg', {}, { clip: 'blob' })), 'shrink');
    for (const m of ['grow', 'shrink', 'clip', 'scroll']) assert.equal(resolveOverflow(mk('svg', { overflow: m })), m);
});

test('v2 panels migrate with the overflow defaults', async () => {
    const m = migrateV2({ id: 'x', kind: 'lower-third', content: { title: { text: 'a' } } });
    assert.equal(m.design.layout.overflow, 'auto');
});

test('background fit and slice are normalised', async () => {
    const bg = (b) => normalizeDesign({ background: b }).background;
    assert.equal(bg({}).fit, 'stretch');
    assert.equal(bg({ type: 'image' }).fit, 'cover');
    assert.equal(bg({ type: 'gif' }).fit, 'cover');
    assert.equal(bg({ type: 'svg' }).fit, 'stretch');
    assert.equal(bg({ type: 'animated-svg' }).fit, 'stretch');
    assert.equal(bg({ type: 'image', fit: 'slice' }).fit, 'slice');
    assert.equal(bg({ type: 'image', fit: 'bogus' }).fit, 'cover');
    assert.deepEqual(bg({}).slice, { top: 0, right: 20, bottom: 0, left: 10 });
    assert.deepEqual(bg({ slice: { top: -4, right: 80, bottom: 'x', left: 12.5 } }).slice, { top: 0, right: 49, bottom: 0, left: 12.5 });
    assert.deepEqual(normalizeDesign(normalizeDesign({ background: { type: 'svg', fit: 'slice' } })), normalizeDesign({ background: { type: 'svg', fit: 'slice' } }));
});
