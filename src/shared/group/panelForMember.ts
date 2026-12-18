import type { Panel } from '../model/Panel';
import { newId } from '../model/newId';
import { normalizeContentFor } from '../model/normalizeContentFor';
import { deriveName } from '../model/deriveName';
import { GENERIC_SAMPLE } from '../presets/GENERIC_SAMPLE';
import type { GroupMember } from './GroupMember';
import type { GroupRef } from './GroupRef';

/** The hidden dock panel for one member of the group instance `instanceId`. */
export function panelForMember(m: GroupMember, instanceId: string, ref: GroupRef): Panel {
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
}
