import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { planGroupChange } from '../../src/view/sequence/planGroupChange';
import { GroupSequencer } from '../../src/view/sequence/GroupSequencer';
import type { SequencerIo } from '../../src/view/sequence/SequencerIo';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const air = (on: boolean) => ({ air: on, collapsed: !on });

test('plan: exits first, then the layout moves, then entrances; empty steps are left out', () => {
    const now = { a: air(true), b: air(false), c: air(true) };
    expect(planGroupChange(now, { a: false, b: true, c: true })).toEqual([
        { kind: 'exit', ids: ['a'] },
        { kind: 'layout', collapsed: { a: true, b: false, c: false } },
        { kind: 'enter', ids: ['b'] },
    ]);
    expect(planGroupChange(now, { a: true, b: false, c: true })).toEqual([]);
    expect(planGroupChange(now, { a: true, b: true, c: true })).toEqual([
        { kind: 'layout', collapsed: { a: false, b: false, c: false } },
        { kind: 'enter', ids: ['b'] },
    ]);
    expect(planGroupChange(now, { a: true, b: false, c: false })).toEqual([
        { kind: 'exit', ids: ['c'] },
        { kind: 'layout', collapsed: { a: false, b: true, c: true } },
    ]);
});

/** a fake view: exits take `exitMs`, a relayout reports `moves`, and everything is logged with the time it happened at */
function rig(exitMs = 400, moves = true, reduced = false) {
    const t0 = Date.now();
    const log: string[] = [];
    const at = () => Date.now() - t0;
    const io: SequencerIo = {
        apply: (patch) => { for (const [id, m] of Object.entries(patch)) log.push(`${at()} ${id} ${JSON.stringify(m)}`); },
        exited: (ids) => new Promise((resolve) => setTimeout(() => { log.push(`${at()} exited ${ids}`); resolve(); }, exitMs)),
        relayout: async () => moves,
        wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
        reduced: () => reduced,
    };
    const seq = new GroupSequencer(io);
    return { seq, log };
}

test('slot swap: the new member enters only after the old one has finished leaving', async () => {
    const { seq, log } = rig(400, false);
    seq.reset({ guest: true, host: false });
    log.length = 0;
    void seq.set({ guest: false, host: true });
    await vi.advanceTimersByTimeAsync(399);
    expect(log.some((l) => l.includes('"air":true'))).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(log.filter((l) => l.includes('host'))).toEqual(['400 host {"collapsed":false}', '400 host {"air":true}']);
});

test('hide: what hangs from the member moves only after its exit has finished, then glides for 300 ms', async () => {
    const { seq, log } = rig(500, true);
    seq.reset({ ticker: true, name: true, tag: true });
    log.length = 0;
    void seq.set({ ticker: true, name: false, tag: true });
    await vi.advanceTimersByTimeAsync(499);
    expect(log.some((l) => l.includes('"collapsed":true'))).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(log).toContain('500 name {"collapsed":true}');
});

test('show: the layout makes room first, then the member enters after the glide', async () => {
    const { seq, log } = rig(500, true);
    seq.reset({ ticker: true, name: false, tag: true });
    log.length = 0;
    void seq.set({ ticker: true, name: true, tag: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(log).toContain('0 name {"collapsed":false}');
    expect(log.some((l) => l.includes('"air":true'))).toBe(false);
    await vi.advanceTimersByTimeAsync(299);
    expect(log.some((l) => l.includes('"air":true'))).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(log).toContain('300 name {"air":true}');
});

test('show with nothing moving does not wait for a glide', async () => {
    const { seq, log } = rig(500, false);
    seq.reset({ a: false });
    log.length = 0;
    void seq.set({ a: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(log).toContain('0 a {"air":true}');
});

test('the latest wish wins: a swap cancelled mid-exit leaves nothing half shown', async () => {
    const { seq, log } = rig(400, false);
    seq.reset({ guest: true, host: false });
    void seq.set({ guest: false, host: true });
    await vi.advanceTimersByTimeAsync(200);
    void seq.set({ guest: true, host: false }); // back again before the exit finished
    await vi.advanceTimersByTimeAsync(2000);
    expect(seq.state()).toEqual({ guest: air(true), host: air(false) });
    expect(log.some((l) => l.includes('host {"air":true}'))).toBe(false);
});

test('a new wish waits for an exit that is still running before anything else enters', async () => {
    const { seq, log } = rig(400, false);
    seq.reset({ a: true, b: false, c: false });
    void seq.set({ a: false, b: true, c: false });
    await vi.advanceTimersByTimeAsync(100);
    void seq.set({ a: false, b: false, c: true }); // b was never shown; c must still wait for a
    await vi.advanceTimersByTimeAsync(299);
    expect(log.some((l) => l.includes('c {"air":true}'))).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(seq.state().c.air).toBe(true);
    expect(seq.state().b.air).toBe(false);
});

test('reduced motion: no waiting between steps', async () => {
    const { seq } = rig(400, true, true);
    seq.reset({ a: true, b: false });
    void seq.set({ a: false, b: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(seq.state()).toEqual({ a: air(false), b: air(true) });
});
