import type { Phase } from '../../shared/sync/Phase';
import { enforceSlots } from './enforceSlots';
import { GLIDE_MS } from './GLIDE_MS';
import { GRACE_MS } from './GRACE_MS';
import type { DirectorPort } from './DirectorPort';
import type { Plan } from './Plan';
import { planTransition } from './planTransition';
import type { Presented } from './Presented';
import type { WantedPanel } from './WantedPanel';

/**
 * The one place that orders what viewers see. It holds what is on screen for every panel (`Presented`), is told what is wanted,
 * and plays the plan from `planTransition`: exits, then layout, then entrances, each starting when the one before has finished.
 * A new wish re-plans from what is on screen at that moment (see the interruption rules in docs/architecture/view-transitions.md).
 */
export class Director {
    private presented = new Map<string, Presented>();
    /** the animation each panel that is entering or leaving is playing; it holds the panel's place until it has arrived */
    private running = new Map<string, Promise<void>>();
    private target = new Map<string, WantedPanel>();
    private generation = 0;
    private playing: Promise<void> | null = null;
    private settleUntil = 0;

    constructor(private port: DirectorPort) {}

    /** what is on screen for each panel */
    phases(): ReadonlyMap<string, Phase> {
        return new Map([...this.presented].map(([id, p]) => [id, p.phase]));
    }

    /** take this at once, with nothing playing (the first state, reduced motion) */
    reset(input: ReadonlyMap<string, WantedPanel>): void {
        this.generation++;
        this.playing = null;
        this.running.clear();
        const wanted = enforceSlots(input, () => 'off');
        this.adopt(wanted);
        for (const [id, w] of wanted) {
            const h = this.port.panel(id);
            if (w.on) h?.show();
            else h?.hide();
            this.presented.set(id, { phase: w.on ? 'on' : 'off', collapsed: !w.on, grouped: !!w.group });
        }
        this.target = wanted;
        this.publishLayout();
        this.publish();
    }

    /** the shared state wants these panels on air; resolves when the plan has played (or a newer one took over) */
    set(input: ReadonlyMap<string, WantedPanel>): Promise<void> {
        const wanted = enforceSlots(input, (id) => this.presented.get(id)?.phase ?? 'off');
        if (this.port.reduced()) {
            this.reset(wanted);
            return Promise.resolve();
        }
        this.adopt(wanted);
        if (this.playing && sameWish(this.target, wanted)) return this.playing;
        this.target = wanted;
        const mine = ++this.generation;
        const plan = planTransition(this.presented, new Map([...wanted].map(([id, w]) => [id, w.on])), this.port.now() < this.settleUntil);
        const done = this.play(plan, mine).finally(() => {
            if (mine === this.generation) this.playing = null;
        });
        this.playing = done;
        this.publish();
        return done;
    }

    /** panels that appeared or went away */
    private adopt(wanted: ReadonlyMap<string, WantedPanel>) {
        for (const id of [...this.presented.keys()]) {
            if (!wanted.has(id)) {
                this.presented.delete(id);
                this.running.delete(id);
            }
        }
        for (const [id, w] of wanted) if (!this.presented.has(id)) this.presented.set(id, { phase: 'off', collapsed: true, grouped: !!w.group });
    }

    private async play(plan: Plan, mine: number): Promise<void> {
        const live = () => mine === this.generation;
        for (const id of plan.restore) void this.start(id, 'reverse');
        for (const step of plan.steps) {
            if (step.kind === 'exit') {
                await Promise.all(step.ids.map((id) => this.leave(id)));
            } else if (step.kind === 'layout') {
                for (const [id, collapsed] of Object.entries(step.collapsed)) {
                    const p = this.presented.get(id);
                    if (p) p.collapsed = collapsed;
                }
                this.publishLayout();
                const moved = await this.port.relayout();
                if (!live()) return;
                const now = this.port.now();
                if (moved) this.settleUntil = now + GLIDE_MS;
                if (this.settleUntil > now) await this.port.wait(this.settleUntil - now);
            } else {
                await Promise.all(step.ids.map((id) => this.start(id, 'enter')));
            }
            if (!live()) return;
        }
    }

    /** one panel leaves: it exits, or turns around if it is entering, or is waited for if it is already leaving */
    private leave(id: string): Promise<void> {
        const phase = this.presented.get(id)?.phase;
        if (phase === 'exiting') return this.running.get(id) ?? Promise.resolve();
        return this.start(id, phase === 'entering' ? 'reverse' : 'exit');
    }

    private start(id: string, how: 'enter' | 'exit' | 'reverse'): Promise<void> {
        const p = this.presented.get(id);
        const h = this.port.panel(id);
        if (!p || !h) return Promise.resolve();
        const reversing = how === 'reverse';
        const going: Phase = how === 'enter' || (reversing && p.phase === 'exiting') ? 'entering' : 'exiting';
        const arrived: Phase = going === 'entering' ? 'on' : 'off';
        if (!reversing && h.duration() === 0) {
            if (how === 'enter') h.show();
            else h.hide();
            this.running.delete(id);
            p.phase = arrived;
            this.publish();
            return Promise.resolve();
        }
        const played = how === 'enter' ? h.enter() : how === 'exit' ? h.exit() : h.reverse();
        p.phase = going;
        let reported = false;
        const silent = this.port.wait(h.duration() + GRACE_MS).then(() => {
            if (!reported) h.finish();
        });
        const run: Promise<void> = Promise.race([played.then(() => { reported = true; }), silent]).then(() => {
            if (this.running.get(id) !== run) return;
            this.running.delete(id);
            const now = this.presented.get(id);
            if (now) now.phase = arrived;
            this.publish();
        });
        this.running.set(id, run);
        this.publish();
        return run;
    }

    private publishLayout() {
        this.port.setCollapsed(new Map([...this.presented].filter(([, p]) => p.grouped).map(([id, p]) => [id, p.collapsed])));
    }

    private publish() {
        const phases: Record<string, Phase> = {};
        for (const [id, p] of this.presented) phases[id] = p.phase;
        const waiting = [...this.target].filter(([id, w]) => w.on && this.presented.get(id)?.phase === 'off').map(([id]) => id);
        this.port.report({ phases, waiting });
    }
}

function sameWish(a: ReadonlyMap<string, WantedPanel>, b: ReadonlyMap<string, WantedPanel>): boolean {
    if (a.size !== b.size) return false;
    for (const [id, w] of a) if (b.get(id)?.on !== w.on) return false;
    return true;
}
