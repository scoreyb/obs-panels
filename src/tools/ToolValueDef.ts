/** A value a tool publishes, usable as {toolId.name} in text. */
export interface ToolValueDef {
    name: string;
    type: 'text' | 'number' | 'duration' | 'bool';
    label: string;
}
