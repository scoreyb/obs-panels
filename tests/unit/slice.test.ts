import { test } from 'vitest';
import assert from 'node:assert/strict';
import { pctFromCap } from '../../src/shared/slice/pctFromCap';
import { prefixSvgIds } from '../../src/shared/slice/prefixSvgIds';
import { sliceCaps } from '../../src/shared/slice/sliceCaps';
import { sliceCells } from '../../src/shared/slice/sliceCells';
import { svgViewBox } from '../../src/shared/slice/svgViewBox';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test('cap sizes keep the artwork aspect: side caps scale with the height', () => {
    const nat = { w: 400, h: 100 };
    const c = sliceCaps(768, 192, nat, { top: 0, right: 10, bottom: 0, left: 3 });
    near(c.l, 12 * 1.92);
    near(c.r, 40 * 1.92);
    near(c.t, 0);
    // growing taller grows the caps, never the middle's share
    const tall = sliceCaps(768, 384, nat, { top: 0, right: 10, bottom: 0, left: 3 });
    near(tall.r, 40 * 3.84);
    // top/bottom caps follow the width
    const t = sliceCaps(800, 100, nat, { top: 10, right: 0, bottom: 5, left: 0 });
    near(t.t, 10 * 2);
    near(t.b, 5 * 2);
});

test('each cap is at most a quarter of the box, so text keeps half the width', () => {
    const c = sliceCaps(100, 400, { w: 100, h: 100 }, { top: 0, right: 49, bottom: 0, left: 49 });
    near(c.l, 25);
    near(c.r, 25);
    const v = sliceCaps(400, 100, { w: 100, h: 100 }, { top: 49, right: 0, bottom: 49, left: 0 });
    near(v.t, 25);
});

test('caps stop scaling with the height past maxH', () => {
    const nat = { w: 400, h: 100 };
    const pct = { top: 0, right: 10, bottom: 0, left: 3 };
    const at = (H) => sliceCaps(768, H, nat, pct, 192 * 1.25).r;
    near(at(192), 40 * 1.92);
    near(at(240), 40 * 2.4); // exactly 1.25 x the design height
    near(at(240), at(600)); // fixed beyond that: only the middle stretches
    near(at(600), at(1000));
});

test('pctFromCap inverts sliceCaps', () => {
    const nat = { w: 400, h: 100 };
    const pct = { top: 8, right: 10, bottom: 4, left: 3 };
    const W = 700, H = 150;
    const c = sliceCaps(W, H, nat, pct);
    near(pctFromCap('left', c.l, W, H, nat), 3);
    near(pctFromCap('right', c.r, W, H, nat), 10);
    near(pctFromCap('top', c.t, W, H, nat), 8);
    near(pctFromCap('bottom', c.b, W, H, nat), 4);
    assert.equal(pctFromCap('left', 99999, W, H, nat), 49);
});

test('sliceCells covers the box exactly and the source exactly', () => {
    const vb = { x: 0, y: 0, w: 400, h: 100 };
    const pct = { top: 0, right: 10, bottom: 0, left: 3 };
    const caps = sliceCaps(768, 192, { w: 400, h: 100 }, pct);
    const cells = sliceCells(768, 192, caps, vb, pct);
    assert.equal(cells.length, 3); // no top/bottom rows
    assert.deepEqual(cells.map((c) => c.col), [0, 1, 2]);
    near(cells[0].width + cells[1].width + cells[2].width, 768);
    near(cells[1].x, caps.l);
    assert.deepEqual(cells[0].viewBox, [0, 0, 12, 100]);
    assert.deepEqual(cells[2].viewBox, [360, 0, 40, 100]);
    const full = sliceCells(500, 300, sliceCaps(500, 300, { w: 100, h: 100 }, { top: 10, right: 10, bottom: 10, left: 10 }), { x: 0, y: 0, w: 100, h: 100 }, { top: 10, right: 10, bottom: 10, left: 10 });
    assert.equal(full.length, 9);
});

test('svg ids are re-prefixed together with everything that points at them', () => {
    const src = `<svg viewBox='0 0 10 10'><defs><linearGradient id='g'/><clipPath id="c"/></defs>` +
        `<rect fill='url(#g)' clip-path="url( #c )" style="stroke:url('#g')"/><use href='#g'/><use xlink:href="#c"/>` +
        `<rect fill='url(#outside)'/><animate id='a' begin='0s; b.end+1s' end='a.begin'/><circle id='b' data-id='keep'/></svg>`;
    const out = prefixSvgIds(src, 'p1-');
    assert.match(out, /id='p1-g'/);
    assert.match(out, /id="p1-c"/);
    assert.match(out, /fill='url\(#p1-g\)'/);
    assert.match(out, /clip-path="url\(#p1-c\)"/);
    assert.match(out, /stroke:url\('#p1-g'\)/);
    assert.match(out, /href='#p1-g'/);
    assert.match(out, /xlink:href="#p1-c"/);
    assert.match(out, /url\(#outside\)/); // unknown targets are left alone
    assert.match(out, /begin='0s; p1-b\.end\+1s'/);
    assert.match(out, /end='p1-a\.begin'/);
    assert.match(out, /data-id='keep'/);
    // two copies never share an id
    const ids = (s) => [...s.matchAll(/\sid=['"]([^'"]+)['"]/g)].map((m) => m[1]);
    const both = [...ids(prefixSvgIds(src, 'x-')), ...ids(prefixSvgIds(src, 'y-'))];
    assert.equal(new Set(both).size, both.length);
    assert.equal(prefixSvgIds('<svg><rect/></svg>', 'p-'), '<svg><rect/></svg>');
});

test('svgViewBox reads the viewBox, then width/height, then falls back', () => {
    assert.deepEqual(svgViewBox("<svg xmlns='x' viewBox='0 0 400 100'>"), { x: 0, y: 0, w: 400, h: 100 });
    assert.deepEqual(svgViewBox('<svg viewBox="-5, 2, 30 40">'), { x: -5, y: 2, w: 30, h: 40 });
    assert.deepEqual(svgViewBox('<svg width="320" height="120">'), { x: 0, y: 0, w: 320, h: 120 });
    assert.deepEqual(svgViewBox('<svg>'), { x: 0, y: 0, w: 100, h: 100 });
});
