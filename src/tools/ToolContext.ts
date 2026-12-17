import type { ToolStateEntry } from './ToolStateEntry';

export interface ToolContext {
    now(): number;
    shownAt: number;
    rng(): number;
    state: ToolStateEntry;
    params(name: string): unknown;
    onChange(): void;
}
