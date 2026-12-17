import type { PanelBoxInFrame } from '../../shared/design/PanelBoxInFrame';
import { dependentsOf } from '../../shared/group/dependentsOf';
import { detachPanel } from '../../shared/group/detachPanel';
import type { AppState } from '../../shared/model/AppState';

/** Delete a panel. Panels attached to it stay where they are (`boxes` has their last resolved positions) and lose the attachment. */
export function removePanel(state: AppState, id: string, boxes?: Map<string, PanelBoxInFrame>): void {
    const i = state.panels.findIndex((p) => p.id === id);
    if (i < 0) return;
    for (const dep of dependentsOf(state.panels, state.panels[i])) detachPanel(dep, boxes?.get(dep.id));
    state.panels.splice(i, 1);
}
