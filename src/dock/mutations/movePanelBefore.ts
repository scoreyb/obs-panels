import type { AppState } from '../../shared/model/AppState';

/** Move a panel to just before another one (`beforeId` null: to the end). Anything else keeps its order. */
export function movePanelBefore(state: AppState, id: string, beforeId: string | null): void {
    const from = state.panels.findIndex((p) => p.id === id);
    if (from < 0 || id === beforeId) return;
    const [panel] = state.panels.splice(from, 1);
    const to = beforeId === null ? state.panels.length : state.panels.findIndex((p) => p.id === beforeId);
    state.panels.splice(to < 0 ? state.panels.length : to, 0, panel);
}
