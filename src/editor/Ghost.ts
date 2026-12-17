import type { Panel } from '../shared/model/Panel';

/** Another panel the stage can show dimmed, to position the draft against it. */
export interface Ghost {
    /** the target key of an attachment to it: a group member's id, or "panel:<panel id>" for a dock panel outside the group */
    key: string;
    name: string;
    /** drawn as it is, always shown */
    panel: Panel;
}
