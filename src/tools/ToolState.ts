import type { ToolStateEntry } from './ToolStateEntry';

/** Saved state of stateful tools on a panel: { [toolId]: { count } }. */
export type ToolState = Record<string, ToolStateEntry>;
