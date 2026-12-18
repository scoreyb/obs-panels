import type { AppState } from '../../shared/model/AppState';
import { CELL_SEP } from './CELL_SEP';

/** panel fields that are stored one level deeper, so two edits to different fields of a design or content are different cells */
const NESTED = ['content', 'design', 'toolState'];
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * The user-editable parts of the state (panels, saved groups, the cue) as flat cells: JSON text by key. Undo works on cells, not on
 * individual mutations, so every action that changes the state is covered, and it can tell which cells somebody else has changed since.
 */
export function cellsOf(state: Pick<AppState, 'panels' | 'groups' | 'cue'>): Map<string, string> {
    const cells = new Map<string, string>();
    cells.set('cue', JSON.stringify(state.cue));
    cells.set('order', JSON.stringify(state.panels.map((p) => p.id)));
    cells.set('gorder', JSON.stringify(state.groups.map((g) => g.id)));
    for (const g of state.groups) cells.set(['g', g.id].join(CELL_SEP), JSON.stringify(g));
    for (const p of state.panels) {
        for (const [key, value] of Object.entries(p)) {
            if (value === undefined) continue;
            if (NESTED.includes(key) && isObj(value)) {
                // an empty one still needs its own cell, or it would be lost when the panel is put back
                if (!Object.keys(value).length) cells.set(['p', p.id, key].join(CELL_SEP), '{}');
                for (const [k, v] of Object.entries(value)) if (v !== undefined) cells.set(['p', p.id, key, k].join(CELL_SEP), JSON.stringify(v));
            } else cells.set(['p', p.id, key].join(CELL_SEP), JSON.stringify(value));
        }
    }
    return cells;
}
