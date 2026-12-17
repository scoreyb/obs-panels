import type { Design } from '../design/Design';
import { getTool } from '../../tools/getTool';

/** What a condition's name is called to the user: a setting's label or a tool value's label ("Finished"), or null when the design has no such name. */
export function conditionLabel(design: Pick<Design, 'params' | 'tools'>, name: string): string | null {
    const param = design.params.find((p) => p.id === name);
    if (param) return param.label;
    const dot = name.indexOf('.');
    const tool = design.tools.find((t) => t.id === name.slice(0, dot));
    const value = dot > 0 && tool ? getTool(tool.kind)?.values.find((v) => v.name === name.slice(dot + 1)) : undefined;
    return value ? `${tool!.id}: ${value.label}` : null;
}
