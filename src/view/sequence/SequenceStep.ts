/** One step of a group's show/hide choreography; each starts when the one before has finished. */
export type SequenceStep =
    /** members leave with their exit animation */
    | { kind: 'exit'; ids: string[] }
    /** the layout changes: `collapsed` says which members count as nothing (dependents glide to their new places) */
    | { kind: 'layout'; collapsed: Record<string, boolean> }
    /** members enter with their entrance animation */
    | { kind: 'enter'; ids: string[] };
