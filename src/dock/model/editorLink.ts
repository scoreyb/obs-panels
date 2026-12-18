import { findGroup } from '../../shared/group/findGroup';
import type { AppState } from '../../shared/model/AppState';
import type { Panel } from '../../shared/model/Panel';

/** The editor page for a panel: a panel of a group opens the group (with this member open), any other panel opens its own design. */
export function editorLink(state: Pick<AppState, 'groups'>, panel: Panel, tab?: string): string {
    const g = panel.group;
    const open = g && findGroup(state, g.groupRef);
    const head = open ? 'editor.html?group=' + (g.groupRef.kind === 'preset' ? 'preset:' : '') + encodeURIComponent(g.groupRef.id) + '&panel=' : 'editor.html?panel=';
    return head + encodeURIComponent(panel.id) + (tab ? '&tab=' + tab : '');
}
