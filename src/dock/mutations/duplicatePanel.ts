import type { PanelBoxInFrame } from '../../shared/design/PanelBoxInFrame';
import { leaveGroup } from '../../shared/group/leaveGroup';
import type { AppState } from '../../shared/model/AppState';
import { newId } from '../../shared/model/newId';

/**
 * Insert a hidden copy right after the panel; returns the copy's id (null when there is no such panel). A copy of a panel of a
 * group leaves the group: an attachment becomes an absolute position at the original's `box`, so it looks the same.
 */
export function duplicatePanel(state: AppState, id: string, boxes?: Map<string, PanelBoxInFrame>): string | null {
    const i = state.panels.findIndex((p) => p.id === id);
    if (i < 0) return null;
    const copy = structuredClone(state.panels[i]);
    copy.id = newId();
    copy.name = copy.name + ' copy';
    copy.display = false;
    copy.shownAt = null;
    copy.toolState = {};
    if (copy.group) leaveGroup(copy, boxes?.get(id));
    state.panels.splice(i + 1, 0, copy);
    return copy.id;
}
