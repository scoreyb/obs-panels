/** A running tool: tells its current values. */
export interface ToolInstance {
    start(): void;
    stop(): void;
    values(): Record<string, unknown>;
}
