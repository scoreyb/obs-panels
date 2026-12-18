import type { AppState } from '../../shared/model/AppState';
import { applyCells } from './applyCells';
import { cellsConflict } from './cellsConflict';
import { cellsOf } from './cellsOf';
import { COALESCE_MS } from './COALESCE_MS';
import { diffCells } from './diffCells';
import { HISTORY_LIMIT } from './HISTORY_LIMIT';
import type { HistoryEntry } from './HistoryEntry';

/**
 * The dock's own undo and redo stacks (in memory). `record` is given the cells before and after each of the dock's own writes; changes
 * that come from elsewhere (the editor, another dock, the view's auto-hide) are never recorded, and an undo only touches the cells
 * its step changed, and is skipped when any of them has been changed elsewhere since.
 */
export class History {
    private undos: HistoryEntry[] = [];
    private redos: HistoryEntry[] = [];

    /** add a step; `coalesce`: join it to the previous step when that changed exactly the same cells a moment ago (typing) */
    record(label: string, before: ReadonlyMap<string, string>, after: ReadonlyMap<string, string>, now: number, coalesce = false): void {
        const changes = diffCells(before, after);
        if (!changes.length) return;
        this.redos = [];
        const key = changes.map((c) => c.cell).sort().join('|');
        const top = this.undos[this.undos.length - 1];
        if (coalesce && top && top.key === key && now - top.at < COALESCE_MS) {
            for (const c of changes) top.changes.find((t) => t.cell === c.cell)!.after = c.after;
            top.at = now;
            if (top.changes.every((c) => c.before === c.after)) this.undos.pop();
            return;
        }
        this.undos.push({ label, changes, key, at: now });
        if (this.undos.length > HISTORY_LIMIT) this.undos.shift();
    }

    private stack(direction: 'undo' | 'redo') {
        return direction === 'undo' ? this.undos : this.redos;
    }

    /** the label of the step an undo or redo would take (null: nothing to do) */
    next(direction: 'undo' | 'redo'): string | null {
        const s = this.stack(direction);
        return s.length ? s[s.length - 1].label : null;
    }

    /** 'conflict' when somebody else changed what the step changed; 'empty' when there is no step */
    check(direction: 'undo' | 'redo', state: AppState): 'ok' | 'conflict' | 'empty' {
        const s = this.stack(direction);
        if (!s.length) return 'empty';
        return cellsConflict(cellsOf(state), s[s.length - 1].changes, direction) ? 'conflict' : 'ok';
    }

    /** take the step back (or forward) in a draft of the state; the step moves to the other stack */
    apply(direction: 'undo' | 'redo', draft: AppState): void {
        const s = this.stack(direction);
        const entry = s.pop();
        if (!entry) return;
        applyCells(draft, entry.changes, direction);
        const other = this.stack(direction === 'undo' ? 'redo' : 'undo');
        other.push({ ...entry, at: 0 });
        if (other.length > HISTORY_LIMIT) other.shift();
    }

    /** forget the step (it can no longer be applied) */
    drop(direction: 'undo' | 'redo'): void {
        this.stack(direction).pop();
    }
}
