import type { Phase } from '../shared/sync/Phase';

interface Timers {
    set(fn: () => void, ms: number): unknown;
    clear(handle: unknown): void;
}

/**
 * Auto-hide: a panel with an auto-hide time is taken off air that long after its entrance has finished (its phase is `on`), not after
 * it was switched on, so waiting behind an exit does not eat into it. Call `update` with the panels and what is on screen whenever
 * either changes; `fire` is called once per time on air.
 */
export class AutoHide {
    /** the panels whose time has started; the handle is null once it has fired */
    private armed = new Map<string, unknown>();

    constructor(private fire: (id: string) => void, private timers: Timers = { set: (fn, ms) => setTimeout(fn, ms), clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>) }) {}

    update(panels: { id: string; display: boolean; autoHide: number }[], phases: Record<string, Phase>): void {
        const ids = new Set(panels.map((p) => p.id));
        for (const id of [...this.armed.keys()]) if (!ids.has(id)) this.disarm(id);
        for (const p of panels) {
            const running = p.display && phases[p.id] === 'on';
            if (!running) this.disarm(p.id);
            else if (p.autoHide > 0 && !this.armed.has(p.id)) {
                this.armed.set(p.id, this.timers.set(() => {
                    this.armed.set(p.id, null);
                    this.fire(p.id);
                }, p.autoHide * 1000));
            }
        }
    }

    private disarm(id: string) {
        if (!this.armed.has(id)) return;
        const h = this.armed.get(id);
        if (h !== null) this.timers.clear(h);
        this.armed.delete(id);
    }

    dispose(): void {
        for (const id of [...this.armed.keys()]) this.disarm(id);
    }
}
