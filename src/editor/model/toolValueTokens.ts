import type { ToolModule } from '../../tools/ToolModule';

/** The {tokens} a tool publishes, for the hint under it: "{id.name}" with a "|mm:ss" format for durations. */
export function toolValueTokens(id: string, mod: ToolModule): string[] {
    return mod.values.map((v) => `{${id}.${v.name}${v.type === 'duration' ? '|mm:ss' : ''}}`);
}
