import type { Design } from '../../shared/design/Design';
import type { PanelContent } from '../../shared/model/PanelContent';
import type { SnapshotMember } from './SnapshotMember';

/** Everything an undo has to put back: the name, the design and content being edited, and in a group all the members and which one is open. */
export interface DraftSnapshot {
    name: string;
    design: Design;
    content: PanelContent;
    members: SnapshotMember[] | null;
    /** the member that was open when the snapshot was taken (undoing a change opens the member it was made to) */
    active: string;
}
