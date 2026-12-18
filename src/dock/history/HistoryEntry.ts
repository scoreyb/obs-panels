import type { CellChange } from './CellChange';

/** One undo step: what the user did and the cells it changed. */
export interface HistoryEntry {
    label: string;
    changes: CellChange[];
    /** the changed cells, for recognising edits to the same fields */
    key: string;
    /** when it was last added to (ms) */
    at: number;
}
