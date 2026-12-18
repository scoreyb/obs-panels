export interface MutateOptions {
    /** play the entrance again after the change */
    replay?: boolean;
    /** what the change is called in "Undo: ..." */
    label?: string;
    /** changes with the same key that follow each other closely are one undo step (a slider drag, typing); the label stands in when absent */
    key?: string;
}
