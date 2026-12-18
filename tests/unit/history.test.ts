import { describe, expect, test } from 'vitest';
import { cueNext } from '../../src/dock/mutations/cueNext';
import { hideAll } from '../../src/dock/mutations/hideAll';
import { movePanelBefore } from '../../src/dock/mutations/movePanelBefore';
import { removePanel } from '../../src/dock/mutations/removePanel';
import { toggleLive } from '../../src/dock/mutations/toggleLive';
import { toggleLock } from '../../src/dock/mutations/toggleLock';
import { History } from '../../src/dock/history/History';
import { cellsOf } from '../../src/dock/history/cellsOf';
import { defaultPanel } from '../../src/shared/model/defaultPanel';
import { emptyState } from '../../src/shared/model/emptyState';
import type { AppState } from '../../src/shared/model/AppState';

const stateOf = (n: number): AppState => {
    const s = emptyState();
    s.panels = Array.from({ length: n }, (_, i) => ({ ...defaultPanel('classic'), id: 'p' + i, name: 'P' + i }));
    return s;
};

/** a dock in miniature: its own writes are recorded, `elsewhere` changes the state without recording */
function rig(n = 3) {
    let state = stateOf(n);
    const h = new History();
    let t = 0;
    const act = (label: string, mutate: (s: AppState) => void, coalesce = false, dt = 5000) => {
        const before = cellsOf(state);
        const next = structuredClone(state);
        mutate(next);
        state = next;
        t += dt;
        h.record(label, before, cellsOf(state), t, coalesce);
    };
    const elsewhere = (mutate: (s: AppState) => void) => {
        const next = structuredClone(state);
        mutate(next);
        state = next;
    };
    const step = (d: 'undo' | 'redo') => {
        const verdict = h.check(d, state);
        if (verdict === 'conflict') h.drop(d);
        else if (verdict === 'ok') {
            const next = structuredClone(state);
            h.apply(d, next);
            state = next;
        }
        return verdict;
    };
    return { get state() { return state; }, h, act, elsewhere, step };
}
const live = (s: AppState) => s.panels.filter((p) => p.display).map((p) => p.id);
const ids = (s: AppState) => s.panels.map((p) => p.id);

describe('dock history', () => {
    test('Live, Next cue, Clear all and lock undo and redo exactly, including the cue and shownAt', () => {
        const r = rig(3);
        const start = structuredClone(r.state);
        r.act('Live · P0', (s) => toggleLive(s, 'p0'));
        r.act('Next cue', cueNext);
        r.act('Lock · P2', (s) => toggleLock(s, 'p2'));
        r.act('Clear all', hideAll);
        const end = structuredClone(r.state);
        expect(r.h.next('undo')).toBe('Clear all');
        for (let i = 0; i < 4; i++) expect(r.step('undo')).toBe('ok');
        expect(r.state).toEqual(start);
        expect(r.step('undo')).toBe('empty');
        expect(r.h.next('redo')).toBe('Live · P0');
        for (let i = 0; i < 4; i++) expect(r.step('redo')).toBe('ok');
        expect(r.state).toEqual(end);
    });

    test('a new action clears the redo stack; the stack is capped at 100', () => {
        const r = rig(2);
        r.act('Live', (s) => toggleLive(s, 'p0'));
        r.step('undo');
        expect(r.h.next('redo')).toBe('Live');
        r.act('Live again', (s) => toggleLive(s, 'p1'));
        expect(r.h.next('redo')).toBeNull();
        for (let i = 0; i < 150; i++) r.act('flip ' + i, (s) => toggleLive(s, 'p0'));
        let n = 0;
        while (r.step('undo') === 'ok') n++;
        expect(n).toBe(100);
    });

    test('an action that changes nothing is not a step', () => {
        const r = rig(2);
        r.act('Clear all', hideAll);
        expect(r.h.next('undo')).toBeNull();
    });

    test('typing in one field within a second is one step; a pause or another field starts a new one', () => {
        const r = rig(1);
        const type = (text: string, dt: number, field: 'title' | 'subtitle' = 'title') => r.act('Edit', (s) => { (s.panels[0].content as unknown as Record<string, unknown>)[field] = text; }, true, dt);
        type('H', 5000);
        type('He', 200);
        type('Hel', 300);
        expect(r.h.next('undo')).toBe('Edit');
        type('Hello', 1500); // a pause: a new step
        type('x', 100, 'subtitle'); // another field: a new step
        r.step('undo');
        expect(r.state.panels[0].content.subtitle).not.toBe('x');
        expect(r.state.panels[0].content.title).toBe('Hello');
        r.step('undo');
        expect(r.state.panels[0].content.title).toBe('Hel');
        r.step('undo');
        expect(r.state.panels[0].content.title).not.toBe('Hel');
        expect(r.h.next('undo')).toBeNull();
    });

    test('typing that ends where it began leaves no step', () => {
        const r = rig(1);
        const was = r.state.panels[0].content.title;
        r.act('Edit', (s) => { s.panels[0].content.title = 'a'; }, true, 5000);
        r.act('Edit', (s) => { s.panels[0].content.title = was; }, true, 100);
        expect(r.h.next('undo')).toBeNull();
    });

    test('a reorder (a drag) is one step, and undo puts the order back', () => {
        const r = rig(4);
        r.act('Reorder · P0', (s) => movePanelBefore(s, 'p0', 'p3'));
        expect(ids(r.state)).toEqual(['p1', 'p2', 'p0', 'p3']);
        r.step('undo');
        expect(ids(r.state)).toEqual(['p0', 'p1', 'p2', 'p3']);
        r.step('redo');
        expect(ids(r.state)).toEqual(['p1', 'p2', 'p0', 'p3']);
    });

    test('a removed panel comes back whole, in its place', () => {
        const r = rig(3);
        const before = structuredClone(r.state.panels[1]);
        r.act('Remove · P1', (s) => removePanel(s, 'p1'));
        expect(ids(r.state)).toEqual(['p0', 'p2']);
        r.step('undo');
        expect(ids(r.state)).toEqual(['p0', 'p1', 'p2']);
        expect(r.state.panels[1]).toEqual(before);
        r.step('redo');
        expect(ids(r.state)).toEqual(['p0', 'p2']);
    });

    test('changes from elsewhere are not clobbered: undo reverts only the cells the step changed', () => {
        const r = rig(3);
        r.act('Live · P0', (s) => toggleLive(s, 'p0'));
        r.elsewhere((s) => { s.panels[1].content.title = 'Edited in the editor'; s.panels.push({ ...defaultPanel('classic'), id: 'px', name: 'PX' }); });
        expect(r.step('undo')).toBe('ok');
        expect(live(r.state)).toEqual([]);
        expect(r.state.panels[1].content.title).toBe('Edited in the editor');
        expect(ids(r.state)).toEqual(['p0', 'p1', 'p2', 'px']);
    });

    test('a step whose cells were changed elsewhere since is skipped (and dropped)', () => {
        const r = rig(2);
        r.act('Live · P0', (s) => toggleLive(s, 'p0'));
        r.act('Live · P1', (s) => toggleLive(s, 'p1'));
        r.elsewhere((s) => { s.panels[1].display = false; }); // the view's auto-hide, or another dock
        expect(r.step('undo')).toBe('conflict');
        expect(live(r.state)).toEqual(['p0']);
        expect(r.h.next('undo')).toBe('Live · P0'); // the one after it is still there
        expect(r.step('undo')).toBe('ok');
        expect(live(r.state)).toEqual([]);
    });

    test('a reorder survives a panel being added elsewhere, but not another reorder', () => {
        const r = rig(3);
        r.act('Reorder', (s) => movePanelBefore(s, 'p0', null));
        r.elsewhere((s) => s.panels.push({ ...defaultPanel('classic'), id: 'px', name: 'PX' }));
        expect(r.step('undo')).toBe('ok');
        expect(ids(r.state)).toEqual(['p0', 'p1', 'p2', 'px']);
        r.act('Reorder', (s) => movePanelBefore(s, 'p0', null));
        r.elsewhere((s) => movePanelBefore(s, 'p1', null));
        expect(r.step('undo')).toBe('conflict');
    });
});

describe('locking a live panel', () => {
    test('takes its live slot mates off air in the same write; unlocked mates only', () => {
        const s = stateOf(3);
        for (const p of s.panels) p.group = { instanceId: 'g', groupRef: { kind: 'preset', id: 'x' }, memberId: p.id, slot: 's' } as never;
        s.panels[2].group!.slot = 'other';
        s.panels.forEach((p) => (p.display = true));
        toggleLock(s, 'p0');
        expect(live(s)).toEqual(['p0', 'p2']);
        expect(s.panels[0].locked).toBe(true);
        // locking one that is off air takes nothing off
        const t = stateOf(2);
        for (const p of t.panels) p.group = { instanceId: 'g', groupRef: { kind: 'preset', id: 'x' }, memberId: p.id, slot: 's' } as never;
        t.panels[1].display = true;
        toggleLock(t, 'p0');
        expect(live(t)).toEqual(['p1']);
    });
});
