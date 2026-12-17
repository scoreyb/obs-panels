/** One tool instance in a design: `design.tools = [{ id, kind, ...settings }]`. Plain data, never code. */
export interface ToolConfig {
    id: string;
    kind: string;
    [setting: string]: unknown;
}
