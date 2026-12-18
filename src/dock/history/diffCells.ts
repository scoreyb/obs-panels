import type { CellChange } from './CellChange';

/** The cells that differ between two states. */
export function diffCells(before: ReadonlyMap<string, string>, after: ReadonlyMap<string, string>): CellChange[] {
    const out: CellChange[] = [];
    for (const [cell, b] of before) {
        const a = after.get(cell);
        if (a !== b) out.push({ cell, before: b, after: a });
    }
    for (const [cell, a] of after) if (!before.has(cell)) out.push({ cell, before: undefined, after: a });
    return out;
}
