import type { AppState } from '../../shared/model/AppState';
import { newId } from '../../shared/model/newId';

/** Insert a hidden copy right after the panel; returns the copy's id (null when there is no such panel). */
export function duplicatePanel(state: AppState, id: string): string | null {
    const i = state.panels.findIndex((p) => p.id === id);
    if (i < 0) return null;
    const copy = structuredClone(state.panels[i]);
    copy.id = newId();
    copy.name = copy.name + ' copy';
    copy.display = false;
    copy.shownAt = null;
    copy.toolState = {};
    state.panels.splice(i + 1, 0, copy);
    return copy.id;
}
