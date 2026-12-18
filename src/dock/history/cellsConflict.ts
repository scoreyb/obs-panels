import type { CellChange } from './CellChange';

const ids = (json: string | undefined): string[] => (json ? (JSON.parse(json) as string[]) : []);

/**
 * Whether somebody else has changed any cell of a step since: the cells must still hold what the step left (`expect`: its after for
 * an undo, its before for a redo). The order of the lists is compared only between the items both sides still have, so a panel added
 * elsewhere does not block undoing a reorder. The cue pointer is never a conflict.
 */
export function cellsConflict(current: ReadonlyMap<string, string>, changes: CellChange[], direction: 'undo' | 'redo'): boolean {
    for (const c of changes) {
        if (c.cell === 'cue') continue; // only a pointer into the list: it is put back, never a reason to skip
        const expect = direction === 'undo' ? c.after : c.before;
        const now = current.get(c.cell);
        if (c.cell === 'order' || c.cell === 'gorder') {
            const want = ids(expect);
            const have = ids(now);
            const common = new Set(want.filter((id) => have.includes(id)));
            if (JSON.stringify(want.filter((id) => common.has(id))) !== JSON.stringify(have.filter((id) => common.has(id)))) return true;
        } else if (now !== expect) return true;
    }
    return false;
}
