import { panelForMember } from './panelForMember';
import type { Panel } from '../model/Panel';
import { newId } from '../model/newId';
import type { GroupMember } from './GroupMember';
import type { GroupRef } from './GroupRef';

/** One hidden panel per member, in member order, all of one new group instance. */
export function panelsFromGroup(group: { members: GroupMember[] }, ref: GroupRef): Panel[] {
    const instanceId = newId();
    return group.members.map((m) => panelForMember(m, instanceId, ref));
}
