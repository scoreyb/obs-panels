import type { Panel } from '../model/Panel';
import { withFormat } from '../template/withFormat';
import type { Param } from './Param';
import { paramValues } from './paramValues';

/** Lookup for renderTemplate(): parameter values. Durations show as mm:ss unless a format is given; a choice shows its label ({id|value} gives the raw value). */
export function templateLookup(design: { params?: Param[] } | null | undefined, panel?: { content?: Partial<Panel['content']> } | null): (name: string) => unknown {
    const values = paramValues(design, panel);
    const defs: Record<string, Param> = Object.fromEntries(((design && design.params) || []).map((p) => [p.id, p]));
    return (name) => {
        if (!Object.hasOwn(values, name)) return undefined;
        const p = defs[name];
        if (p.type === 'duration') return withFormat(values[name], 'time');
        if (p.type === 'choice') return withFormat(((p.options || []).find((o) => o.value === values[name]) || {}).label ?? values[name], '', values[name]);
        return values[name];
    };
}
