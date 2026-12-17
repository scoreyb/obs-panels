import type { AppState } from './AppState';

export function exportJson(state: Pick<AppState, 'panels'> & Partial<AppState>): string {
    return JSON.stringify({ app: 'obs-panels', version: 3, panels: state.panels, designs: state.designs || [] }, null, 2);
}
