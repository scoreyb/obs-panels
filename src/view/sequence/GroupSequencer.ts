import type { MemberAir } from './MemberAir';
import { GLIDE_MS } from './GLIDE_MS';
import { planGroupChange } from './planGroupChange';
import type { SequencerIo } from './SequencerIo';

/**
 * Plays the show/hide choreography of one group instance so animations never overlap: exits finish before the layout moves, the
 * layout finishes moving before entrances start. A newer wish replaces the one being played (the steps not yet started are dropped,
 * and it first waits for any exit still running).
 */
export class GroupSequencer {
    private current: Record<string, MemberAir> = {};
    private exiting = new Map<string, Promise<void>>();
    private generation = 0;

    constructor(private io: SequencerIo) {}

    /** take this state at once, with no animation (the first state, so a reload does not replay every entrance) */
    reset(want: Record<string, boolean>): void {
        this.generation++;
        this.current = Object.fromEntries(Object.entries(want).map(([id, on]) => [id, { air: on, collapsed: !on }]));
        this.io.apply(Object.fromEntries(Object.entries(this.current).map(([id, m]) => [id, { ...m }])));
    }

    /** what the group is doing now */
    state(): Record<string, MemberAir> {
        return this.current;
    }

    /** the state wants these members on air (id -> on air) */
    async set(want: Record<string, boolean>): Promise<void> {
        const mine = ++this.generation;
        for (const id of Object.keys(this.current)) if (!(id in want)) delete this.current[id];
        for (const id of Object.keys(want)) {
            if (this.current[id]) continue;
            this.current[id] = { air: false, collapsed: true }; // new: nothing until its turn comes
            this.io.apply({ [id]: { air: false, collapsed: true } });
        }
        const steps = planGroupChange(this.current, want);
        const live = () => mine === this.generation;
        const reduced = this.io.reduced();
        // an exit still running must finish first, unless that member is coming back
        const pending = [...this.exiting].filter(([id]) => !want[id]).map(([, p]) => p);
        if (pending.length && !reduced) {
            await Promise.all(pending);
            if (!live()) return;
        }
        for (const step of steps) {
            if (step.kind === 'exit') {
                for (const id of step.ids) this.mark(id, { air: false });
                const done = this.io.exited(step.ids);
                for (const id of step.ids) {
                    const p = done.then(() => { if (this.exiting.get(id) === p) this.exiting.delete(id); });
                    this.exiting.set(id, p);
                }
                if (!reduced) await done;
            } else if (step.kind === 'layout') {
                for (const [id, collapsed] of Object.entries(step.collapsed)) this.mark(id, { collapsed });
                const moved = await this.io.relayout();
                if (live() && moved && !reduced) await this.io.wait(GLIDE_MS);
            } else {
                for (const id of step.ids) this.mark(id, { air: true });
            }
            if (!live()) return;
        }
    }

    private mark(id: string, patch: Partial<MemberAir>) {
        this.current[id] = { ...(this.current[id] ?? { air: false, collapsed: true }), ...patch };
        this.io.apply({ [id]: patch });
    }
}
