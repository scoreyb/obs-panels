/** One step that can be undone: the state from before the change, what the change was, and when it last happened. */
export interface HistoryEntry<T> {
    before: T;
    label: string;
    /** changes with the same key that follow each other closely are one entry (a slider drag, typing, arrow nudges) */
    key?: string;
    at: number;
}
