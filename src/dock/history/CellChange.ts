/** One cell of the dock's undoable state that a step changed: JSON before and after (undefined: the cell did not exist). */
export interface CellChange {
    cell: string;
    before: string | undefined;
    after: string | undefined;
}
