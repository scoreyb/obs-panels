import type { PanelBoxInFrame } from '../design/PanelBoxInFrame';
import type { AppState } from '../model/AppState';
import { normalizeContentFor } from '../model/normalizeContentFor';
import type { GroupMember } from './GroupMember';
import type { GroupRef } from './GroupRef';
import { instancesOf } from './instancesOf';
import { leaveGroup } from './leaveGroup';
import { panelForMember } from './panelForMember';

/**
 * Bring dock instances of the group `from` in line with `members` (now saved as `to`): the panels of each member take its design and
 * slot, members that are new appear as hidden panels, panels of members that are gone leave the group (an attachment turns into the
 * position `boxes` has for the panel). `only` limits it to some instances. Returns how many panels were updated.
 */
export function syncGroupInstances(state: AppState, from: GroupRef, to: GroupRef, members: GroupMember[], only?: string[], boxes?: Map<string, PanelBoxInFrame>): number {
    let updated = 0;
    for (const instanceId of instancesOf(state, from)) {
        if (only && !only.includes(instanceId)) continue;
        const mine = state.panels.filter((p) => p.group?.instanceId === instanceId);
        for (const p of mine) {
            const m = members.find((x) => x.memberId === p.group!.memberId);
            if (!m) {
                leaveGroup(p, boxes?.get(p.id));
                updated++;
                continue;
            }
            p.group!.groupRef = { ...to };
            p.design = structuredClone(m.design);
            if (m.slot) p.group!.slot = m.slot;
            else delete p.group!.slot;
            p.designRef = null;
            p.content = normalizeContentFor(p.design, p.content);
            updated++;
        }
        const last = state.panels.map((p) => p.group?.instanceId).lastIndexOf(instanceId);
        const fresh = members.filter((m) => !mine.some((p) => p.group?.memberId === m.memberId)).map((m) => panelForMember(m, instanceId, to));
        state.panels.splice(last + 1, 0, ...fresh);
        updated += fresh.length;
    }
    return updated;
}
