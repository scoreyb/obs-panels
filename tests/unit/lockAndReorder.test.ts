import { describe, expect, test, vi } from 'vitest';
import { autoScrollSpeed } from '../../src/dock/model/autoScrollSpeed';
import { dropPosition } from '../../src/dock/model/dropPosition';
import { onAirSummary } from '../../src/dock/model/onAirSummary';
import { cueNext } from '../../src/dock/mutations/cueNext';
import { hideAll } from '../../src/dock/mutations/hideAll';
import { movePanelBefore } from '../../src/dock/mutations/movePanelBefore';
import { toggleLive } from '../../src/dock/mutations/toggleLive';
import { toggleLock } from '../../src/dock/mutations/toggleLock';
import { nextCueIndex } from '../../src/shared/cue/nextCueIndex';
import { slotHolder } from '../../src/shared/group/slotHolder';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { emptyState } from '../../src/shared/model/emptyState';
import { normalizePanel } from '../../src/shared/model/normalizePanel';
import type { AppState } from '../../src/shared/model/AppState';
import { AutoHide } from '../../src/view/AutoHide';
import { enforceSlots } from '../../src/view/director/enforceSlots';

const stateOf = (n: number): AppState => {
    const s = emptyState();
    s.panels = Array.from({ length: n }, (_, i) => ({ ...defaultPanel('classic'), id: 'p' + i, name: 'P' + i }));
    return s;
};
const live = (s: AppState) => s.panels.filter((p) => p.display).map((p) => p.id);

describe('lock', () => {
    test('locked is normalised and only stored when true', () => {
        expect(normalizePanel({ locked: true }).locked).toBe(true);
        expect('locked' in normalizePanel({ locked: 'yes' })).toBe(false);
        expect('locked' in normalizePanel({})).toBe(false);
        const s = stateOf(1);
        toggleLock(s, 'p0');
        expect(s.panels[0].locked).toBe(true);
        toggleLock(s, 'p0');
        expect('locked' in s.panels[0]).toBe(false);
    });

    test('Next cue never cues a locked panel and never hides one', () => {
        const s = stateOf(4);
        s.panels[0].display = true;
        s.panels[0].locked = true; // on air, locked
        s.panels[1].display = true; // on air, not locked
        s.panels[2].locked = true; // off, locked: never cued
        cueNext(s);
        expect(live(s)).toEqual(['p0', 'p3']);
        expect(nextCueIndex(s.panels, 0)).toBe(1);
        cueNext(s); // p1 is the only candidate left
        expect(live(s)).toEqual(['p0', 'p1']);
        s.panels[1].display = true;
        s.panels[3].display = true;
        expect(nextCueIndex(s.panels, 0)).toBe(-1); // only p2 is off and it is locked
    });

    test('Clear all leaves locked panels on air', () => {
        const s = stateOf(3);
        s.panels.forEach((p) => (p.display = true));
        s.panels[1].locked = true;
        hideAll(s);
        expect(live(s)).toEqual(['p1']);
    });

    test('a locked panel can still be switched by its own Live button', () => {
        const s = stateOf(1);
        s.panels[0].locked = true;
        toggleLive(s, 'p0');
        expect(live(s)).toEqual(['p0']);
        toggleLive(s, 'p0');
        expect(live(s)).toEqual([]);
    });

    test('counts and the next cue account for locks', () => {
        const s = stateOf(3);
        s.panels[0].display = true;
        s.panels[0].locked = true;
        s.panels[1].locked = true;
        expect(onAirSummary(s.panels, 0)).toEqual({ total: 3, live: 1, locked: 2, next: 2, clearable: false });
        s.panels[2].display = true;
        expect(onAirSummary(s.panels, 0)).toMatchObject({ next: -1, clearable: true });
    });

    test('locking wins a slot: the slot mate cannot go live in the dock, and the view would not show it anyway', () => {
        const s = stateOf(2);
        for (const p of s.panels) p.group = { instanceId: 'g', groupRef: { kind: 'preset', id: 'x' }, memberId: p.id, slot: 's' } as never;
        s.panels[0].display = true;
        s.panels[0].locked = true;
        toggleLive(s, 'p1');
        expect(live(s)).toEqual(['p0']);
        const w = new Map([
            ['p0', { on: true, group: 'g', slot: 's', locked: true }],
            ['p1', { on: true, group: 'g', slot: 's' }],
        ]);
        expect([...enforceSlots(w, (id) => (id === 'p0' ? 'on' : 'off'))].map(([id, x]) => [id, x.on])).toEqual([['p0', true], ['p1', false]]);
    });
});

describe('reorder', () => {
    const ids = (s: AppState) => s.panels.map((p) => p.id);
    test('a panel goes before another, or to the end', () => {
        const s = stateOf(4);
        movePanelBefore(s, 'p0', 'p3');
        expect(ids(s)).toEqual(['p1', 'p2', 'p0', 'p3']);
        movePanelBefore(s, 'p3', 'p1');
        expect(ids(s)).toEqual(['p3', 'p1', 'p2', 'p0']);
        movePanelBefore(s, 'p3', null);
        expect(ids(s)).toEqual(['p1', 'p2', 'p0', 'p3']);
        movePanelBefore(s, 'p1', 'p1');
        movePanelBefore(s, 'nope', 'p1');
        movePanelBefore(s, 'p1', 'nope');
        expect(ids(s)).toEqual(['p2', 'p0', 'p3', 'p1']); // an unknown target means the end
    });

    test('the drop position counts the cards above the pointer; edges scroll faster the nearer they are', () => {
        expect(dropPosition([50, 150, 250], 0)).toBe(0);
        expect(dropPosition([50, 150, 250], 160)).toBe(2);
        expect(dropPosition([50, 150, 250], 999)).toBe(3);
        expect(dropPosition([], 10)).toBe(0);
        expect(autoScrollSpeed(300, 100, 600)).toBe(0);
        expect(autoScrollSpeed(110, 100, 600)).toBeLessThan(0);
        expect(autoScrollSpeed(95, 100, 600)).toBeLessThan(autoScrollSpeed(130, 100, 600));
        expect(autoScrollSpeed(590, 100, 600)).toBeGreaterThan(autoScrollSpeed(560, 100, 600));
    });
});

describe('auto-hide counts from when the entrance has finished', () => {
    const rig = () => {
        vi.useFakeTimers();
        const fired: string[] = [];
        const timers = { set: (fn: () => void, ms: number) => setTimeout(fn, ms), clear: (h: unknown) => clearTimeout(h as ReturnType<typeof setTimeout>) };
        return { fired, hide: new AutoHide((id) => fired.push(id), timers) };
    };
    const p = (display: boolean) => [{ id: 'a', display, autoHide: 5 }];

    test('not while it waits or enters, only once it is on', () => {
        const { hide, fired } = rig();
        hide.update(p(true), { a: 'off' });
        vi.advanceTimersByTime(10_000);
        hide.update(p(true), { a: 'entering' });
        vi.advanceTimersByTime(10_000);
        expect(fired).toEqual([]);
        hide.update(p(true), { a: 'on' });
        vi.advanceTimersByTime(4999);
        expect(fired).toEqual([]);
        vi.advanceTimersByTime(1);
        expect(fired).toEqual(['a']);
        hide.update(p(true), { a: 'on' }); // still on screen before the state catches up: it does not fire twice
        vi.advanceTimersByTime(10_000);
        expect(fired).toEqual(['a']);
        vi.useRealTimers();
    });

    test('switching it off or leaving cancels, and the time starts over next time it is on', () => {
        const { hide, fired } = rig();
        hide.update(p(true), { a: 'on' });
        vi.advanceTimersByTime(3000);
        hide.update(p(false), { a: 'exiting' });
        vi.advanceTimersByTime(10_000);
        expect(fired).toEqual([]);
        hide.update(p(true), { a: 'on' });
        vi.advanceTimersByTime(4999);
        expect(fired).toEqual([]);
        vi.advanceTimersByTime(1);
        expect(fired).toEqual(['a']);
        vi.useRealTimers();
    });

    test('a panel with no auto-hide time never fires', () => {
        const { hide, fired } = rig();
        hide.update([{ id: 'a', display: true, autoHide: 0 }], { a: 'on' });
        vi.advanceTimersByTime(100_000);
        expect(fired).toEqual([]);
        vi.useRealTimers();
    });
});

describe('a locked panel holding a slot', () => {
    const pair = () => {
        const s = stateOf(3);
        for (const p of s.panels.slice(0, 2)) p.group = { instanceId: 'g', groupRef: { kind: 'preset', id: 'x' }, memberId: p.id, slot: 's' } as never;
        s.panels[0].display = true;
        s.panels[0].locked = true;
        return s;
    };
    test('the slot mate cannot go live and Next cue skips it, until the holder is unlocked or off', () => {
        const s = pair();
        expect(slotHolder(s.panels, s.panels[1])?.id).toBe('p0');
        expect(slotHolder(s.panels, s.panels[2])).toBeNull();
        toggleLive(s, 'p1');
        expect(live(s)).toEqual(['p0']);
        expect(nextCueIndex(s.panels, 0)).toBe(2);
        cueNext(s);
        expect(live(s)).toEqual(['p0', 'p2']);
        toggleLock(s, 'p0');
        expect(slotHolder(s.panels, s.panels[1])).toBeNull();
        expect(nextCueIndex(s.panels, 0)).toBe(1);
        toggleLive(s, 'p1'); // now an ordinary swap
        expect(live(s)).toEqual(['p1', 'p2']);
    });
});
