import type { GroupMember } from '../../shared/group/GroupMember';
import type { GroupRef } from '../../shared/group/GroupRef';
import { panelsFromGroup } from '../../shared/group/panelsFromGroup';
import type { AppState } from '../../shared/model/AppState';

/** Add a hidden panel for each member of a group, in member order, as one group instance. Returns the new panels' ids. */
export function addGroup(state: AppState, group: { members: GroupMember[] }, ref: GroupRef): string[] {
    const panels = panelsFromGroup(group, ref);
    state.panels.push(...panels);
    return panels.map((p) => p.id);
}
