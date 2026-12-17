import { test } from 'vitest';
import assert from 'node:assert/strict';
import { computeSnap } from '../../src/editor/snap/computeSnap';

const common = { size: { w: 400, h: 200 }, safe: { x: 96, y: 54 }, threshold: 8 };
const run = (o) => computeSnap({ ...common, ...o });

test('left edge snaps to the screen edge', () => {
    const r = run({ base: { x: 96, y: 500 }, offset: { x: -92, y: 0 } }); // left edge at 4
    assert.equal(r.x, -96);
    assert.ok(r.guides.some((g) => g.axis === 'x' && g.value === 0 && g.kind === 'edge'));
});

test('centre snaps to the frame centre, odd sizes included', () => {
    const r = run({ size: { w: 401, h: 200 }, base: { x: 0, y: 500 }, offset: { x: 755, y: 0 } });
    assert.equal(r.x, 960 - 200.5);
    assert.ok(r.guides.some((g) => g.axis === 'x' && g.value === 960 && g.kind === 'centre'));
});

test('edges snap to the safe area, right edge too', () => {
    const left = run({ base: { x: 0, y: 500 }, offset: { x: 101, y: 0 } });
    assert.equal(left.x, 96);
    assert.equal(left.guides.find((g) => g.axis === 'x').kind, 'safe');
    const right = run({ base: { x: 0, y: 500 }, offset: { x: 1920 - 96 - 400 - 5, y: 0 } });
    assert.equal(right.x, 1920 - 96 - 400);
    const bottom = run({ base: { x: 0, y: 0 }, offset: { x: 0, y: 1080 - 54 - 200 + 6 } });
    assert.equal(bottom.y, 1080 - 54 - 200);
});

test('axes snap independently', () => {
    const r = run({ base: { x: 0, y: 0 }, offset: { x: 757, y: 300 } }); // x centres (centre 957), y has nothing near
    assert.equal(r.x, 760);
    assert.equal(r.y, 304); // grid
    assert.equal(r.guides.filter((g) => g.axis === 'y').length, 0);
    const both = run({ base: { x: 0, y: 0 }, offset: { x: 757, y: 442 } }); // middle at 542 -> 540
    assert.equal(both.y, 440);
    assert.deepEqual(both.guides.map((g) => g.axis).sort(), ['x', 'y']);
});

test('outside the threshold the 8px grid applies', () => {
    const r = run({ base: { x: 0, y: 0 }, offset: { x: 123, y: 301 } });
    assert.equal(r.x, 120);
    assert.equal(r.y, 304);
    assert.deepEqual(r.guides, []);
});

test('shift bypasses snapping and the grid', () => {
    const r = run({ base: { x: 0, y: 0 }, offset: { x: 757.4, y: 442.6 }, shift: true });
    assert.equal(r.x, 757);
    assert.equal(r.y, 443);
    assert.deepEqual(r.guides, []);
});

test('snap off keeps the grid but no guides; threshold scales with zoom', () => {
    const off = run({ base: { x: 0, y: 0 }, offset: { x: 757, y: 442 }, snap: false });
    assert.equal(off.x, 760);
    assert.deepEqual(off.guides, []);
    const wide = run({ base: { x: 0, y: 0 }, offset: { x: 745, y: 0 }, threshold: 20 }); // centre 945, 15 away
    assert.equal(wide.x, 760);
    const narrow = run({ base: { x: 0, y: 0 }, offset: { x: 745, y: 0 }, threshold: 8 });
    assert.equal(narrow.x, 744);
});
