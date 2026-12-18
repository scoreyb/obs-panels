import type { Design } from '../shared/design/Design';
import type { PanelContent } from '../shared/model/PanelContent';

/** A member to add to the group being edited. */
export interface NewMember {
    name: string;
    design: Design;
    /** the sample text it is shown with (absent: generic) */
    sampleContent?: Partial<PanelContent> | null;
}
