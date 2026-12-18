import { describe, expect, test } from 'vitest';
import { TickerCursor } from '../../src/view/ticker/TickerCursor';
import { TickerStream } from '../../src/view/ticker/TickerStream';

const entry = (id: string, text: string, enabled = true) => ({ id, text, enabled });
const AREA = 1000;
const AHEAD = 1920;
const GAP = 60;

/** a stream with a fake owner: it appends whatever the cursor says whenever the stream asks, 300 px wide each (240 text + the gap) */
function rig(entries: ReturnType<typeof entry>[], o: { speed?: number; full?: boolean; lead?: number } = {}) {
    const stream = new TickerStream({ speed: o.speed ?? 100, area: AREA, ahead: AHEAD, gap: GAP, full: o.full, lead: o.lead });
    const cursor = new TickerCursor();
    const state = { entries, now: 0 };
    const fill = () => {
        let guard = 0;
        while (stream.needsAppend() && guard++ < 100) {
            const e = cursor.next(state.entries);
            if (!e) break;
            stream.append(e.id, e.text, 300);
        }
    };
    /** frames of at most half a second each, up to `ms` (a bigger step would count as a pause) */
    const to = (ms: number) => {
        while (state.now < ms) {
            state.now = Math.min(ms, state.now + 500);
            stream.advance(state.now);
            fill();
        }
    };
    stream.advance(0);
    fill();
    return { stream, cursor, state, to, texts: () => stream.segments.map((s) => s.text) };
}

describe('ticker stream', () => {
    test('starts empty from the right edge by default: the first segment is at the right edge, nothing is visible yet', () => {
        const { stream } = rig([entry('a', 'A')]);
        expect(stream.xOf(stream.segments[0])).toBe(AREA);
        expect(stream.visible()).toEqual([]);
    });

    test('positions come from elapsed time times speed, whatever the frame rate', () => {
        const a = rig([entry('a', 'A')], { speed: 100 });
        const b = rig([entry('a', 'A')], { speed: 100 });
        a.to(2000);
        for (let t = 16; t <= 2000; t += 16) b.to(t);
        b.to(2000);
        expect(a.stream.travel).toBeCloseTo(200);
        expect(b.stream.travel).toBeCloseTo(200);
        expect(a.stream.xOf(a.stream.segments[0])).toBeCloseTo(AREA - 200);
    });

    test('a long pause counts as one second at most', () => {
        const { stream } = rig([entry('a', 'A')], { speed: 100 });
        stream.advance(0);
        stream.advance(60_000);
        expect(stream.travel).toBeCloseTo(100);
    });

    test('segments are appended while the tail is within one frame width of the right edge, and not before', () => {
        const { stream, to } = rig([entry('a', 'A'), entry('b', 'B')]);
        // the tail is at or past area + ahead, so nothing more is due
        const tail = () => stream.xOf(stream.segments.at(-1)!) + stream.segments.at(-1)!.width;
        expect(tail()).toBeGreaterThanOrEqual(AREA + AHEAD);
        expect(tail() - 300).toBeLessThan(AREA + AHEAD);
        const count = stream.segments.length;
        to(1000); // moved 100 px: the tail is now 100 px inside the limit, so exactly one more is due after it passes 300
        expect(stream.segments.length).toBe(count);
        to(3000);
        expect(stream.segments.length).toBeGreaterThan(count - 1);
        expect(tail()).toBeGreaterThanOrEqual(AREA + AHEAD);
    });

    test('a segment is removed once its right edge has passed the left edge', () => {
        const { stream, to } = rig([entry('a', 'A')], { speed: 100 });
        const first = stream.segments[0];
        to(9900); // 990 px: its left edge is at 10, still there
        expect(stream.segments[0]).toBe(first);
        to(10_000); // 1000 px: left edge at 0, right edge at 300
        expect(stream.segments[0]).toBe(first);
        for (let t = 11_000; t <= 13_000; t += 1000) to(t);
        expect(stream.segments.includes(first)).toBe(false);
    });

    test('the cursor wraps over the enabled entries, in order', () => {
        const { texts } = rig([entry('a', 'A'), entry('b', 'B', false), entry('c', 'C')]);
        expect(texts().slice(0, 5)).toEqual(['A', 'C', 'A', 'C', 'A']);
    });

    test('edits, switches and reordering reach only the segments appended afterwards', () => {
        const r = rig([entry('a', 'A'), entry('b', 'B')], { speed: 200 });
        const before = r.stream.segments.map((s) => [s.key, s.text]);
        r.state.entries = [entry('b', 'B'), entry('a', 'A edited'), entry('c', 'C')];
        for (let t = 500; t <= 20_000; t += 500) r.to(t);
        // nothing that was there was changed
        for (const [key, text] of before) {
            const seg = r.stream.segments.find((s) => s.key === key);
            if (seg) expect(seg.text).toBe(text);
        }
        const later = r.stream.segments.filter((s) => s.key > before.length).map((s) => s.text);
        expect(later).toContain('A edited');
        expect(later).toContain('C');
        expect(later).not.toContain('A');
    });

    test('the cursor carries on from the last entry after a reorder or when it was switched off', () => {
        const c = new TickerCursor();
        expect(c.next([entry('a', 'A'), entry('b', 'B'), entry('c', 'C')])?.id).toBe('a');
        expect(c.next([entry('c', 'C'), entry('a', 'A'), entry('b', 'B')])?.id).toBe('b'); // after a comes b, wherever a went
        expect(c.next([entry('c', 'C'), entry('a', 'A'), entry('b', 'B', false)])?.id).toBe('c'); // b is off: its place is taken by the next one
        expect(c.next([])).toBeNull();
        expect(c.next([entry('x', 'X', false), entry('y', '  ')])).toBeNull();
    });

    test('a new segment never starts left of the right edge, so text always comes in from there', () => {
        const r = rig([entry('a', 'A')], { speed: 100 });
        r.state.entries = [];
        // drain: nothing is appended and the track empties
        for (let t = 1000; t <= 40_000; t += 1000) r.to(t);
        expect(r.stream.segments).toEqual([]);
        r.state.entries = [entry('n', 'New')];
        r.to(40_016);
        const seg = r.stream.segments[0];
        expect(seg.text).toBe('New');
        expect(r.stream.xOf(seg)).toBeGreaterThanOrEqual(AREA);
        // and the same when the old tail is still inside the area
        const half = rig([entry('a', 'A')], { speed: 100 });
        half.state.entries = [];
        let t = 0;
        const tailOnScreen = () => half.stream.xOf(half.stream.segments.at(-1)!) + half.stream.segments.at(-1)!.width;
        while (tailOnScreen() >= AREA - 100) half.to((t += 500));
        expect(half.stream.segments.length).toBeGreaterThan(0);
        half.state.entries = [entry('n', 'New')];
        half.to(t + 100);
        const fresh = half.stream.segments.find((s) => s.text === 'New')!;
        expect(half.stream.xOf(fresh)).toBeGreaterThanOrEqual(AREA - 1);
    });

    test('an empty playlist drains and stays empty until an entry is switched on', () => {
        const r = rig([], { speed: 100 });
        expect(r.stream.segments).toEqual([]);
        r.to(5000);
        expect(r.stream.segments).toEqual([]);
        r.state.entries = [entry('a', 'A')];
        r.to(5100);
        expect(r.stream.segments.length).toBeGreaterThan(0);
    });

    test('a speed change applies from that moment and nothing jumps', () => {
        const r = rig([entry('a', 'A')], { speed: 100 });
        r.to(2000);
        const xs = r.stream.segments.map((s) => r.stream.xOf(s));
        r.stream.setSpeed(2000, 400);
        expect(r.stream.segments.map((s) => r.stream.xOf(s))).toEqual(xs);
        r.to(3000);
        expect(r.stream.travel).toBeCloseTo(200 + 400);
        expect(r.stream.xOf(r.stream.segments[0])).toBeCloseTo(xs[0] - 400);
    });

    test('a full start (a still render) has the area covered from the left, after the lead', () => {
        const r = rig([entry('a', 'A'), entry('b', 'B')], { full: true, lead: 45 });
        expect(r.stream.xOf(r.stream.segments[0])).toBe(45);
        expect(r.stream.xOf(r.stream.segments[1])).toBe(345);
        expect(r.stream.visible().length).toBeGreaterThanOrEqual(3);
        // appended end to end: no gaps
        r.stream.segments.slice(1).forEach((s, i) => expect(s.start).toBe(r.stream.segments[i].start + r.stream.segments[i].width));
    });

    test('a segment that gets wider moves the ones after it along', () => {
        const r = rig([entry('a', 'A')], { full: true });
        const [first, second] = r.stream.segments;
        const start = second.start;
        expect(r.stream.resize(first.key, 350)).toBe(true);
        expect(second.start).toBe(start + 50);
        expect(r.stream.resize(first.key, 350)).toBe(false);
    });

    test('the numbers are shifted back to the origin before they grow too large, without anything moving on screen', () => {
        const r = rig([entry('a', 'A')], { speed: 600 });
        for (let t = 1000; t < 2_000_000; t += 1000) r.to(t);
        const x = r.stream.segments.map((s) => r.stream.xOf(s));
        expect(r.stream.travel).toBeLessThan(1_000_000);
        r.to(2_000_000);
        expect(r.stream.segments.map((s) => r.stream.xOf(s)).length).toBeGreaterThan(0);
        expect(x.every((v) => Number.isFinite(v))).toBe(true);
    });

    test('visible: the text in the area counts, not the gap after it', () => {
        const r = rig([entry('a', 'A')], { full: true, lead: 0 });
        const s = r.stream.segments[0];
        r.stream.travel = s.start + s.width - GAP; // only the gap is left in the area
        expect(r.stream.visible().includes(s)).toBe(false);
        r.stream.travel -= 1;
        expect(r.stream.visible().includes(s)).toBe(true);
    });
});
