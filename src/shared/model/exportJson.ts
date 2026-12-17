import type { AppState } from './AppState';

export function exportJson(state: Pick<AppState, 'panels'> & Partial<AppState>): string {
    return JSON.stringify({ app: 'obs-panels', version: 4, panels: state.panels, designs: state.designs || [], groups: state.groups || [] }, null, 2);
}
