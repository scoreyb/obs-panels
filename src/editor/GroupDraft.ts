import type { GroupRef } from '../shared/group/GroupRef';

/** What the editor knows about the group being edited (a saved group opened with ?group=). */
export interface GroupDraft {
    ref: GroupRef | null;
    members: { memberId: string; name: string; slot: string; /** the name of the member it is attached to */ attachedTo: string | null }[];
}
