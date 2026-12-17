import type { Design } from '../design/Design';
import type { PanelContent } from '../model/PanelContent';

/** One member of a group: a design with the content it is shown with. */
export interface GroupMember {
    memberId: string;
    name: string;
    design: Design;
    sampleContent: PanelContent | null;
    /** members of one group instance with the same slot replace each other on air (absent: not exclusive) */
    slot?: string;
}
