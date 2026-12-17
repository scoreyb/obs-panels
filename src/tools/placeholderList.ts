import type { Design } from '../shared/design/Design';
import type { Placeholder } from './Placeholder';
import { getTool } from './getTool';

/** Everything that may appear in a {placeholder}: [{ name, insert, label, group }] for params, then each tool's values. */
export function placeholderList(design: Pick<Design, 'params' | 'tools'> | null | undefined): Placeholder[] {
    const out: Placeholder[] = ((design && design.params) || []).map((p) => ({ name: p.id, insert: p.id, label: p.label, group: 'field' }));
    for (const t of (design && design.tools) || []) {
        const mod = getTool(t.kind);
        if (!mod) continue;
        for (const v of mod.values) out.push({ name: `${t.id}.${v.name}`, insert: `${t.id}.${v.name}${v.type === 'duration' ? '|mm:ss' : ''}`, label: v.label, group: t.id });
    }
    return out;
}
