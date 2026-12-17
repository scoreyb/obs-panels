import type { ToolInstance } from './ToolInstance';
import type { ToolModule } from './ToolModule';

/** A design's running tools for one panel. */
export interface Toolset {
    tools: { id: string; mod: ToolModule; inst: ToolInstance }[];
    /** true when some tool's values change with time (a counter's do not) */
    needsTick: boolean;
    start(): void;
    stop(): void;
    values(): Record<string, unknown>;
    lookup(name: string): unknown;
    /** the plain value of a tool value or setting (a duration is a number, not formatted), for conditions */
    raw(name: string): unknown;
}
