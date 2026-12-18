import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Director } from '../../src/view/director/Director';
import type { DirectorPort } from '../../src/view/director/DirectorPort';
import type { PanelHandle } from '../../src/view/director/PanelHandle';
import type { WantedPanel } from '../../src/view/director/WantedPanel';
import type { PhaseReport } from '../../src/shared/sync/PhaseReport';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** a fake rendered panel: shown (1) or hidden (0) with `progress` moving at a steady rate; it can be turned around mid-way */
class FakePanel implements PanelHandle {
    private base = 0;
    private dir: 1 | -1 | 0 = 0;
    private t0 = 0;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private waiters: (() => void)[] = [];
    finished = 0;
    constructor(readonly id: string, private ms: number, private log: string[], private mute = false) {}
    duration = () => this.ms;
    /** how visible it is now, 0 to 1 */
    get progress(): number {
        if (!this.dir) return this.base;
        return Math.min(1, Math.max(0, this.base + (this.dir * (Date.now() - this.t0)) / this.ms));
    }
    private go(dir: 1 | -1, what: string): Promise<void> {
        this.base = this.progress;
        this.dir = dir;
        this.t0 = Date.now();
        this.log.push(`${Date.now()} ${this.id} ${what} from ${this.base.toFixed(2)}`);
        clearTimeout(this.timer);
        const arrived = new Promise<void>((r) => this.waiters.push(r));
        if (!this.mute) this.timer = setTimeout(() => this.arrive(), (dir === 1 ? 1 - this.base : this.base) * this.ms);
        return arrived;
    }
    private arrive() {
        this.base = this.dir === 1 ? 1 : 0;
        this.dir = 0;
        clearTimeout(this.timer);
        this.log.push(`${Date.now()} ${this.id} arrived at ${this.base}`);
        this.waiters.splice(0).forEach((r) => r());
    }
    enter = () => this.go(1, 'enter');
    exit = () => this.go(-1, 'exit');
    reverse = () => this.go(this.dir === 1 ? -1 : 1, 'reverse');
    finish = () => {
        this.finished++;
        if (this.dir) this.arrive();
    };
    show = () => { this.base = 1; this.dir = 0; this.log.push(`${Date.now()} ${this.id} show`); };
    hide = () => { this.base = 0; this.dir = 0; this.log.push(`${Date.now()} ${this.id} hide`); };
}

function rig(o: { ms?: number; moves?: boolean; reduced?: boolean; mute?: string[]; zero?: string[] } = {}) {
    const t0 = Date.now();
    const log: string[] = [];
    const reports: PhaseReport[] = [];
    const panels = new Map<string, FakePanel>();
    const collapsed: string[] = [];
    const state = { moves: o.moves ?? false, reduced: o.reduced ?? false };
    const port: DirectorPort = {
        panel: (id) => panels.get(id),
        setCollapsed: (m) => collapsed.push(`${Date.now() - t0} ${JSON.stringify([...m])}`),
        relayout: async () => state.moves,
        wait: (ms) => new Promise((r) => setTimeout(r, ms)),
        now: () => Date.now(),
        reduced: () => state.reduced,
        report: (r) => reports.push(structuredClone(r)),
    };
    const director = new Director(port);
    const add = (id: string, ms = o.ms ?? 400) => panels.set(id, new FakePanel(id, o.zero?.includes(id) ? 0 : ms, log, o.mute?.includes(id)));
    const wanted = (spec: Record<string, boolean | [boolean, string]>, group = false): Map<string, WantedPanel> =>
        new Map(Object.entries(spec).map(([id, v]) => {
            const [on, slot] = Array.isArray(v) ? v : [v, null];
            return [id, { on, group: group ? 'g' : null, slot }];
        }));
    const events = () => log.map((l) => l.replace(/^(\d+)/, (n) => String(Number(n) - t0)));
    const phase = (id: string) => director.phases().get(id);
    return { director, add, wanted, panels, events, state, reports, collapsed, phase, port };
}

test('Next cue: the incoming panel does not start until the outgoing one has finished leaving', async () => {
    const r = rig({ ms: 400 });
    r.add('a'); r.add('b');
    r.director.reset(r.wanted({ a: true, b: false }));
    void r.director.set(r.wanted({ a: false, b: true }));
    await vi.advanceTimersByTimeAsync(399);
    expect(r.panels.get('b')!.progress).toBe(0);
    expect(r.events().some((e) => e.includes('b enter'))).toBe(false);
    expect(r.phase('a')).toBe('exiting');
    expect(r.phase('b')).toBe('off');
    await vi.advanceTimersByTimeAsync(1);
    expect(r.events().filter((e) => e.includes(' b enter'))).toEqual(['400 b enter from 0.00']);
    await vi.advanceTimersByTimeAsync(400);
    expect(r.phase('a')).toBe('off');
    expect(r.phase('b')).toBe('on');
});

test('Clear all: everything leaves together; Live afterwards: everything enters together', async () => {
    const r = rig({ ms: 300 });
    r.add('a'); r.add('b');
    r.director.reset(r.wanted({ a: true, b: true }));
    void r.director.set(r.wanted({ a: false, b: false }));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.events().filter((e) => e.includes('exit'))).toEqual(['0 a exit from 1.00', '0 b exit from 1.00']);
    await vi.advanceTimersByTimeAsync(300);
    void r.director.set(r.wanted({ a: true, b: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.events().filter((e) => e.includes('enter'))).toEqual(['300 a enter from 0.00', '300 b enter from 0.00']);
});

test('the report says what is on screen at each moment, and which wanted panels are still waiting', async () => {
    const r = rig({ ms: 400 });
    r.add('a'); r.add('b');
    r.director.reset(r.wanted({ a: true, b: false }));
    void r.director.set(r.wanted({ a: false, b: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.reports.at(-1)).toEqual({ phases: { a: 'exiting', b: 'off' }, waiting: ['b'] });
    await vi.advanceTimersByTimeAsync(400);
    expect(r.reports.at(-1)).toEqual({ phases: { a: 'off', b: 'entering' }, waiting: [] });
    await vi.advanceTimersByTimeAsync(400);
    expect(r.reports.at(-1)).toEqual({ phases: { a: 'off', b: 'on' }, waiting: [] });
});

test('group: hiding a member lets the others close up only after it has left, then the layout glides for 300 ms', async () => {
    const r = rig({ ms: 500, moves: true });
    r.add('name'); r.add('tag');
    r.director.reset(r.wanted({ name: true, tag: true }, true));
    r.collapsed.length = 0;
    void r.director.set(r.wanted({ name: false, tag: true }, true));
    await vi.advanceTimersByTimeAsync(499);
    expect(r.collapsed).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(r.collapsed).toEqual(['500 [["name",true],["tag",false]]']);
});

test('group: showing a member makes room first, then it enters after the glide', async () => {
    const r = rig({ ms: 500, moves: true });
    r.add('name'); r.add('tag');
    r.director.reset(r.wanted({ name: false, tag: true }, true));
    void r.director.set(r.wanted({ name: true, tag: true }, true));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.collapsed.at(-1)).toContain('["name",false]');
    expect(r.events().some((e) => e.includes('name enter'))).toBe(false);
    await vi.advanceTimersByTimeAsync(299);
    expect(r.events().some((e) => e.includes('name enter'))).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(r.events().some((e) => e === '300 name enter from 0.00')).toBe(true);
});

test('with nothing moving there is no glide to wait for', async () => {
    const r = rig({ moves: false });
    r.add('a');
    r.director.reset(r.wanted({ a: false }, true));
    void r.director.set(r.wanted({ a: true }, true));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.events()).toContain('0 a enter from 0.00');
});

test('the same wish again while a plan is playing does not re-plan: the entrance still waits for the glide', async () => {
    const r = rig({ ms: 200, moves: true });
    r.add('a'); r.add('b');
    r.director.reset(r.wanted({ a: true, b: false }, true));
    void r.director.set(r.wanted({ a: false, b: true }, true));
    await vi.advanceTimersByTimeAsync(250); // a has left, the glide has begun
    r.state.moves = false;
    void r.director.set(r.wanted({ a: false, b: true }, true)); // e.g. a text edit bumped the revision
    await vi.advanceTimersByTimeAsync(0);
    expect(r.events().some((e) => e.includes('b enter'))).toBe(false);
    await vi.advanceTimersByTimeAsync(300);
    expect(r.events().some((e) => e.includes('b enter'))).toBe(true);
});

test('a different wish during the glide still waits for it before anything enters', async () => {
    const r = rig({ ms: 200, moves: true });
    r.add('a'); r.add('b'); r.add('c');
    r.director.reset(r.wanted({ a: true, b: false, c: false }, true));
    void r.director.set(r.wanted({ a: false, b: true, c: false }, true));
    await vi.advanceTimersByTimeAsync(250); // glide running since 200
    r.state.moves = false;
    void r.director.set(r.wanted({ a: false, b: false, c: true }, true));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.events().some((e) => e.includes('c enter'))).toBe(false);
    await vi.advanceTimersByTimeAsync(250);
    expect(r.events().some((e) => e.includes('c enter'))).toBe(true);
    expect(r.events().some((e) => e.includes('b enter'))).toBe(false);
});

test('a running exit finishes first: a new batch wanting something else waits for it', async () => {
    const r = rig({ ms: 400 });
    r.add('a'); r.add('b'); r.add('c');
    r.director.reset(r.wanted({ a: true, b: false, c: false }));
    void r.director.set(r.wanted({ a: false, b: true, c: false }));
    await vi.advanceTimersByTimeAsync(100);
    void r.director.set(r.wanted({ a: false, b: false, c: true })); // b never got to start; c still waits for a
    await vi.advanceTimersByTimeAsync(299);
    expect(r.events().some((e) => e.includes('c enter'))).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(r.events()).toContain('400 c enter from 0.00');
    expect(r.events().some((e) => e.includes('b enter'))).toBe(false);
    expect(r.panels.get('a')!.progress).toBe(0);
});

test('a running exit that is wanted back is reversed from where it has got to, with no jump', async () => {
    const r = rig({ ms: 400 });
    r.add('a'); r.add('b');
    r.director.reset(r.wanted({ a: true, b: false }));
    void r.director.set(r.wanted({ a: false, b: true }));
    await vi.advanceTimersByTimeAsync(100);
    const before = r.panels.get('a')!.progress;
    expect(before).toBeCloseTo(0.75);
    void r.director.set(r.wanted({ a: true, b: false }));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.panels.get('a')!.progress).toBeCloseTo(before);
    expect(r.phase('a')).toBe('entering');
    await vi.advanceTimersByTimeAsync(300);
    expect(r.panels.get('a')!.progress).toBe(1);
    expect(r.phase('a')).toBe('on');
    expect(r.events().some((e) => e.includes('b enter'))).toBe(false);
    expect(r.phase('b')).toBe('off');
});

test('an entrance that is no longer wanted turns around from its current position; the next one waits for it to be gone', async () => {
    const r = rig({ ms: 400 });
    r.add('a'); r.add('b'); r.add('c');
    r.director.reset(r.wanted({ a: false, b: false, c: false }));
    void r.director.set(r.wanted({ a: false, b: true, c: false }));
    await vi.advanceTimersByTimeAsync(100);
    const at = r.panels.get('b')!.progress;
    expect(at).toBeCloseTo(0.25);
    void r.director.set(r.wanted({ a: false, b: false, c: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.panels.get('b')!.progress).toBeCloseTo(at);
    expect(r.phase('b')).toBe('exiting');
    expect(r.events().some((e) => e.includes('c enter'))).toBe(false);
    await vi.advanceTimersByTimeAsync(99);
    expect(r.events().some((e) => e.includes('c enter'))).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(r.panels.get('b')!.progress).toBe(0);
    expect(r.events().some((e) => e.endsWith('c enter from 0.00'))).toBe(true);
    // the turn around took as long as the way it had come
    expect(r.events().find((e) => e.includes('c enter'))!.startsWith('200 ')).toBe(true);
});

test('interrupting twice (on, off, on) keeps the panel continuous', async () => {
    const r = rig({ ms: 400 });
    r.add('a');
    r.director.reset(r.wanted({ a: false }));
    void r.director.set(r.wanted({ a: true }));
    await vi.advanceTimersByTimeAsync(100);
    void r.director.set(r.wanted({ a: false }));
    await vi.advanceTimersByTimeAsync(50);
    const p = r.panels.get('a')!.progress;
    expect(p).toBeCloseTo(0.0, 0);
    void r.director.set(r.wanted({ a: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.panels.get('a')!.progress).toBeCloseTo(p);
    await vi.advanceTimersByTimeAsync(400);
    expect(r.phase('a')).toBe('on');
    expect(r.panels.get('a')!.progress).toBe(1);
});

test('a slot swap written by an older dock (both on) shows only the newcomer, after the old one has left', async () => {
    const r = rig({ ms: 300 });
    r.add('guest'); r.add('host');
    r.director.reset(r.wanted({ guest: [true, 's'], host: [false, 's'] }, true));
    void r.director.set(r.wanted({ guest: [true, 's'], host: [true, 's'] }, true));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.phase('guest')).toBe('exiting');
    expect(r.panels.get('host')!.progress).toBe(0);
    await vi.advanceTimersByTimeAsync(300);
    expect(r.events().some((e) => e.includes('host enter'))).toBe(true);
});

test('an animation that never reports back is finished after its duration plus 150 ms, and the next step goes on', async () => {
    const r = rig({ ms: 400, mute: ['a'] });
    r.add('a'); r.add('b');
    r.director.reset(r.wanted({ a: true, b: false }));
    void r.director.set(r.wanted({ a: false, b: true }));
    await vi.advanceTimersByTimeAsync(549);
    expect(r.panels.get('a')!.finished).toBe(0);
    expect(r.events().some((e) => e.includes('b enter'))).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(r.panels.get('a')!.finished).toBe(1);
    expect(r.events()).toContain('550 b enter from 0.00');
    expect(r.phase('a')).toBe('off');
});

test('a panel that reports in time is not finished again later by its timeout', async () => {
    const r = rig({ ms: 400 });
    r.add('a'); r.add('b');
    r.director.reset(r.wanted({ a: true, b: false }));
    void r.director.set(r.wanted({ a: false, b: true }));
    await vi.advanceTimersByTimeAsync(5000);
    expect(r.panels.get('a')!.finished).toBe(0);
    expect(r.panels.get('b')!.finished).toBe(0);
});

test('the first state is shown at once, with nothing playing', () => {
    const r = rig();
    r.add('a'); r.add('b');
    r.director.reset(r.wanted({ a: true, b: false }));
    expect(r.events()).toEqual(['0 a show', '0 b hide']);
    expect(r.phase('a')).toBe('on');
    expect(r.phase('b')).toBe('off');
});

test('reduced motion: a change is applied at once, in one go', async () => {
    const r = rig({ reduced: true });
    r.add('a'); r.add('b');
    r.director.reset(r.wanted({ a: true, b: false }));
    await r.director.set(r.wanted({ a: false, b: true }));
    expect(r.phase('a')).toBe('off');
    expect(r.phase('b')).toBe('on');
    expect(r.events().filter((e) => e.includes('enter') || e.includes('exit'))).toEqual([]);
});

test('a panel whose animation lasts 0 ms appears and disappears at once, and does not hold anything up', async () => {
    const r = rig({ ms: 400, zero: ['a'] });
    r.add('a'); r.add('b');
    r.director.reset(r.wanted({ a: true, b: false }));
    void r.director.set(r.wanted({ a: false, b: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.events().slice(-2)).toEqual(['0 a hide', '0 b enter from 0.00']);
});

test('a panel that is removed while it is leaving does not hold up the plan', async () => {
    const r = rig({ ms: 400 });
    r.add('a'); r.add('b');
    r.director.reset(r.wanted({ a: true, b: false }));
    void r.director.set(r.wanted({ a: false, b: true }));
    await vi.advanceTimersByTimeAsync(100);
    r.panels.delete('a');
    void r.director.set(r.wanted({ b: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect(r.events().some((e) => e.includes('b enter'))).toBe(true);
    expect([...r.director.phases().keys()]).toEqual(['b']);
});

test('a state with hide: true is the same as the dock switching the panel off (it arrives as a wish like any other)', async () => {
    const r = rig({ ms: 300 });
    r.add('clock');
    r.director.reset(r.wanted({ clock: true }));
    void r.director.set(r.wanted({ clock: false }));
    await vi.advanceTimersByTimeAsync(300);
    expect(r.phase('clock')).toBe('off');
    void r.director.set(r.wanted({ clock: true }));
    await vi.advanceTimersByTimeAsync(300);
    expect(r.phase('clock')).toBe('on');
});
