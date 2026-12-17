import { attachTarget } from '../../shared/group/attachTarget';
import { findGroup } from '../../shared/group/findGroup';
import type { AppState } from '../../shared/model/AppState';
import type { Panel } from '../../shared/model/Panel';

/** What a card says about the group a panel belongs to: its name, and the panel it is attached to (null for none). */
export function groupLabels(state: Pick<AppState, 'groups' | 'panels'>, panel: Panel): { group: string; attachedTo: string | null; slot: string | null } | null {
    if (!panel.group) return null;
    const target = attachTarget(state.panels, panel);
    return { group: findGroup(state, panel.group.groupRef)?.name ?? 'Group', attachedTo: target ? target.name : null, slot: panel.group.slot ?? null };
}
