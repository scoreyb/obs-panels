import type { AppState } from '../../shared/model/AppState';

export function removePanel(state: AppState, id: string): void {
    const i = state.panels.findIndex((p) => p.id === id);
    if (i >= 0) state.panels.splice(i, 1);
}
