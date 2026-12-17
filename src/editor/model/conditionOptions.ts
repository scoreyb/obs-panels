import type { Design } from '../../shared/design/Design';
import { getTool } from '../../tools/getTool';
import type { ConditionOption } from './ConditionOption';

/** What a state can wait for: the design's toggle settings and its tools' on/off values (a countdown's `done`). */
export function conditionOptions(design: Pick<Design, 'params' | 'tools'>): ConditionOption[] {
    const out: ConditionOption[] = design.params.filter((p) => p.type === 'toggle').map((p) => ({ name: p.id, label: p.label }));
    for (const t of design.tools) {
        for (const v of getTool(t.kind)?.values ?? []) if (v.type === 'bool') out.push({ name: `${t.id}.${v.name}`, label: `${t.id}: ${v.label}` });
    }
    return out;
}
