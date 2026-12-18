import { expect, test } from 'vitest';
import { enforceSlots } from '../../src/view/director/enforceSlots';
import { planTransition } from '../../src/view/director/planTransition';
import type { Presented } from '../../src/view/director/Presented';
import type { Phase } from '../../src/shared/sync/Phase';

const at = (phase: Phase, grouped = false): Presented => ({ phase, collapsed: phase === 'off', grouped });
const world = (o: Record<string, Presented>) => new Map(Object.entries(o));
const want = (o: Record<string, boolean>) => new Map(Object.entries(o));

test('Next cue: the outgoing panel exits, then the incoming one enters (ungrouped panels too)', () => {
    const plan = planTransition(world({ a: at('on'), b: at('off') }), want({ a: false, b: true }));
    expect(plan).toEqual({ restore: [], steps: [{ kind: 'exit', ids: ['a'] }, { kind: 'enter', ids: ['b'] }] });
});

test('Clear all: everything leaves together and nothing else is planned', () => {
    const plan = planTransition(world({ a: at('on'), b: at('on'), c: at('off') }), want({ a: false, b: false, c: false }));
    expect(plan.steps).toEqual([{ kind: 'exit', ids: ['a', 'b'] }]);
});

test('Live after Clear all: only entrances', () => {
    expect(planTransition(world({ a: at('off'), b: at('off') }), want({ a: true, b: true })).steps).toEqual([{ kind: 'enter', ids: ['a', 'b'] }]);
});

test('nothing to do: no steps at all', () => {
    expect(planTransition(world({ a: at('on'), b: at('off') }), want({ a: true, b: false }))).toEqual({ restore: [], steps: [] });
});

test('group: exits first, then the layout moves, then entrances; empty phases are left out', () => {
    const now = { a: at('on', true), b: at('off', true), c: at('on', true) };
    expect(planTransition(world(now), want({ a: false, b: true, c: true })).steps).toEqual([
        { kind: 'exit', ids: ['a'] },
        { kind: 'layout', collapsed: { a: true, b: false, c: false } },
        { kind: 'enter', ids: ['b'] },
    ]);
    expect(planTransition(world(now), want({ a: true, b: true, c: true })).steps).toEqual([
        { kind: 'layout', collapsed: { a: false, b: false, c: false } },
        { kind: 'enter', ids: ['b'] },
    ]);
    expect(planTransition(world(now), want({ a: true, b: false, c: false })).steps).toEqual([
        { kind: 'exit', ids: ['c'] },
        { kind: 'layout', collapsed: { a: false, b: true, c: true } },
    ]);
});

test('a member that is off and was made room for, but is no longer wanted, collapses again without an exit', () => {
    const room: Presented = { phase: 'off', collapsed: false, grouped: true };
    expect(planTransition(world({ m: room }), want({ m: false })).steps).toEqual([{ kind: 'layout', collapsed: { m: true } }]);
});

test('states with hide: true are wanted-off like any other: the panel leaves, and enters again when the state stops holding', () => {
    expect(planTransition(world({ clock: at('on') }), want({ clock: false })).steps).toEqual([{ kind: 'exit', ids: ['clock'] }]);
    expect(planTransition(world({ clock: at('off') }), want({ clock: true })).steps).toEqual([{ kind: 'enter', ids: ['clock'] }]);
});

test('interruptions: a panel that is leaving and wanted back is restored at once; one that is entering and wanted just continues', () => {
    const plan = planTransition(world({ a: at('exiting'), b: at('entering'), c: at('off') }), want({ a: true, b: true, c: true }));
    expect(plan).toEqual({ restore: ['a'], steps: [{ kind: 'enter', ids: ['c'] }] });
});

test('interruptions: a panel that is entering and no longer wanted exits (turns around), one already leaving is waited for', () => {
    const plan = planTransition(world({ a: at('entering'), b: at('exiting'), c: at('off') }), want({ a: false, b: false, c: true }));
    expect(plan.steps).toEqual([{ kind: 'exit', ids: ['a', 'b'] }, { kind: 'enter', ids: ['c'] }]);
});

test('a layout glide that is still running holds the entrances back even though nothing moves now', () => {
    const now = world({ a: at('off', true) , b: { phase: 'on', collapsed: false, grouped: true } });
    expect(planTransition(now, want({ a: false, b: true, c: true })).steps).toEqual([{ kind: 'enter', ids: ['c'] }]);
    expect(planTransition(now, want({ a: false, b: true, c: true }), true).steps).toEqual([
        { kind: 'layout', collapsed: { a: true, b: false } },
        { kind: 'enter', ids: ['c'] },
    ]);
});

test('slot exclusivity: of two wanted members of one slot the newcomer wins, and the dock is not needed to take the old one off', () => {
    const w = new Map([
        ['guest', { on: true, group: 'g', slot: 's' }],
        ['host', { on: true, group: 'g', slot: 's' }],
        ['other', { on: true, group: 'g', slot: null }],
    ]);
    const out = enforceSlots(w, (id) => (id === 'guest' ? 'on' : 'off'));
    expect([...out].map(([id, x]) => [id, x.on])).toEqual([['guest', false], ['host', true], ['other', true]]);
    // different group instances do not share slots
    const two = new Map([['a', { on: true, group: 'g1', slot: 's' }], ['b', { on: true, group: 'g2', slot: 's' }]]);
    expect([...enforceSlots(two, () => 'off').values()].every((x) => x.on)).toBe(true);
    // several newcomers: the last listed; all on screen already: the first listed
    expect([...enforceSlots(w, () => 'off')].filter(([, x]) => x.on).map(([id]) => id)).toEqual(['host', 'other']);
    expect([...enforceSlots(w, () => 'on')].filter(([, x]) => x.on).map(([id]) => id)).toEqual(['guest', 'other']);
    // the input is untouched
    expect(w.get('guest')!.on).toBe(true);
});
