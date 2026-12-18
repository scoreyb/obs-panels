import type { AppState } from '../../shared/model/AppState';
import type { GroupEntry } from '../../shared/group/GroupEntry';
import type { Panel } from '../../shared/model/Panel';
import type { CellChange } from './CellChange';
import { CELL_SEP } from './CELL_SEP';

type Bag = Record<string, unknown>;

/** Put the cells of a step back (undo: their before; redo: their after) into a draft of the state. */
export function applyCells(draft: Pick<AppState, 'panels' | 'groups' | 'cue'>, changes: CellChange[], direction: 'undo' | 'redo'): void {
    let order: string[] | null = null;
    let gorder: string[] | null = null;
    // whole fields before the cells inside them, so a field that is replaced or removed is settled before its parts are put in
    const depth = (c: CellChange) => c.cell.split(CELL_SEP).length;
    for (const c of [...changes].sort((a, b) => depth(a) - depth(b))) {
        const value = direction === 'undo' ? c.before : c.after;
        const [kind, id, field, sub] = c.cell.split(CELL_SEP);
        if (c.cell === 'cue') draft.cue = JSON.parse(value ?? '0');
        else if (c.cell === 'order') order = JSON.parse(value ?? '[]');
        else if (c.cell === 'gorder') gorder = JSON.parse(value ?? '[]');
        else if (kind === 'g') {
            const i = draft.groups.findIndex((g) => g.id === id);
            if (value === undefined) {
                if (i >= 0) draft.groups.splice(i, 1);
            } else if (i >= 0) draft.groups[i] = JSON.parse(value);
            else draft.groups.push(JSON.parse(value) as GroupEntry);
        } else if (kind === 'p') {
            let p = draft.panels.find((x) => x.id === id) as unknown as Bag | undefined;
            if (field === 'id' && value === undefined) {
                if (p) draft.panels.splice(draft.panels.indexOf(p as unknown as Panel), 1);
                continue;
            }
            if (!p) {
                if (value === undefined) continue;
                p = { id } as unknown as Bag;
                draft.panels.push(p as unknown as Panel);
            }
            if (sub === undefined) {
                if (value === undefined) delete p[field];
                else p[field] = JSON.parse(value);
            } else {
                const bag = ((p[field] as Bag | undefined) ??= {});
                if (value === undefined) delete bag[sub];
                else bag[sub] = JSON.parse(value);
            }
        }
    }
    if (order) draft.panels = arrange(draft.panels, order, (p) => p.id);
    if (gorder) draft.groups = arrange(draft.groups, gorder, (g) => g.id);
}

/** the items in the given id order, the ones it does not mention after them in their current order */
function arrange<T>(items: T[], order: string[], idOf: (t: T) => string): T[] {
    const by = new Map(items.map((t) => [idOf(t), t]));
    const first = order.flatMap((id) => (by.has(id) ? [by.get(id)!] : []));
    const named = new Set(order);
    return [...first, ...items.filter((t) => !named.has(idOf(t)))];
}
