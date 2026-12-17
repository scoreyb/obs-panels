import type { Panel } from '../model/Panel';
import { newId } from '../model/newId';
import { normalizeContentFor } from '../model/normalizeContentFor';
import { deriveName } from '../model/deriveName';
import { GENERIC_SAMPLE } from '../presets/GENERIC_SAMPLE';
import type { GroupMember } from './GroupMember';
import type { GroupRef } from './GroupRef';

/** One hidden panel per member, in member order, all of one new group instance. */
export function panelsFromGroup(group: { members: GroupMember[] }, ref: GroupRef): Panel[] {
    const instanceId = newId();
    return group.members.map((m) => {
        const design = structuredClone(m.design);
        const content = normalizeContentFor(design, m.sampleContent || GENERIC_SAMPLE);
        return {
            id: newId() + m.memberId.replace(/\W/g, '').slice(0, 6),
            name: m.name || deriveName(design, content),
            display: false,
            autoHide: 0,
            shownAt: null,
            toolState: {},
            designRef: null,
            group: { instanceId, groupRef: { ...ref }, memberId: m.memberId, ...(m.slot ? { slot: m.slot } : {}) },
            content,
            design,
        };
    });
}
