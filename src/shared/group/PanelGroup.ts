import type { GroupRef } from './GroupRef';

/** A panel that belongs to a group instance: all panels with the same `instanceId` are one group on the dock. */
export interface PanelGroup {
    instanceId: string;
    groupRef: GroupRef;
    /** the member this panel is; another member's `layout.attach.to` names it */
    memberId: string;
    /** copied from the member: panels of the instance with the same slot are never on air together */
    slot?: string;
}
