import type { Design } from '../../shared/design/Design';
import type { PanelContent } from '../../shared/model/PanelContent';

/** A member of the group being edited, as the editor holds it. */
export interface SnapshotMember {
    memberId: string;
    name: string;
    slot: string;
    design: Design;
    content: PanelContent;
}
