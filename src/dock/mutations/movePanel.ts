import type { AppState } from '../../shared/model/AppState';

/** Swap the panel with its neighbour above (-1) or below (1); stays put at the ends. */
export function movePanel(state: AppState, id: string, direction: -1 | 1): void {
    const i = state.panels.findIndex((p) => p.id === id);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= state.panels.length) return;
    [state.panels[i], state.panels[j]] = [state.panels[j], state.panels[i]];
}
