import type { HistoryEntry } from './HistoryEntry';

/** Undo and redo over whole snapshots of the state: nothing is inverted, the state from before a change is simply put back. */
export class History<T> {
    private undos: HistoryEntry<T>[] = [];
    private redos: HistoryEntry<T>[] = [];

    constructor(
        /** the most steps kept (the oldest go first) */
        private cap = 100,
        /** changes with one key closer together than this are one step */
        private windowMs = 1000,
    ) {}

    /** whether a change with this key, now, would join the step before it (so there is no need to take a snapshot) */
    joins(key: string | undefined, now: number): boolean {
        const last = this.undos[this.undos.length - 1];
        return !!key && !!last && last.key === key && now - last.at <= this.windowMs;
    }

    /** a change is about to be made: `before` is the state without it. Joins the step before it when the key matches and it is recent. */
    record(before: T, label: string, key: string | undefined, now: number): void {
        this.redos = [];
        if (this.joins(key, now)) {
            this.undos[this.undos.length - 1].at = now;
            return;
        }
        this.undos.push({ before, label, key, at: now });
        if (this.undos.length > this.cap) this.undos.shift();
    }

    /** a change joined the step before it (see `joins`): keep that step open */
    touch(now: number): void {
        this.redos = [];
        const last = this.undos[this.undos.length - 1];
        if (last) last.at = now;
    }

    /** the state to go back to (the caller gives the state it has now, which redo returns to), or null when there is nothing to undo */
    undo(current: T): { state: T; label: string } | null {
        const e = this.undos.pop();
        if (!e) return null;
        this.redos.push({ before: current, label: e.label, at: e.at });
        return { state: e.before, label: e.label };
    }

    redo(current: T): { state: T; label: string } | null {
        const e = this.redos.pop();
        if (!e) return null;
        this.undos.push({ before: current, label: e.label, at: 0 });
        return { state: e.before, label: e.label };
    }

    /** the state the next undo goes back to / the next redo goes to (without doing it) */
    peekUndo(): T | undefined {
        return this.undos[this.undos.length - 1]?.before;
    }

    peekRedo(): T | undefined {
        return this.redos[this.redos.length - 1]?.before;
    }

    undoLabel(): string | null {
        return this.undos[this.undos.length - 1]?.label ?? null;
    }

    redoLabel(): string | null {
        return this.redos[this.redos.length - 1]?.label ?? null;
    }

    get size(): number {
        return this.undos.length;
    }

    clear(): void {
        this.undos = [];
        this.redos = [];
    }
}
