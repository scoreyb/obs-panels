/** One phase of a plan; each starts when the one before has finished. */
export type PlanStep =
    /** panels leave, all at once; one that is still entering turns around, one that is already leaving is waited for */
    | { kind: 'exit'; ids: string[] }
    /** the layout changes: `collapsed` says which group members count as nothing (what hangs from them glides to its new place) */
    | { kind: 'layout'; collapsed: Record<string, boolean> }
    /** panels come on, all at once */
    | { kind: 'enter'; ids: string[] };
