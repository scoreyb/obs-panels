import type { Design } from '../design/Design';
import type { DesignRef } from '../designref/DesignRef';
import type { ToolState } from '../../tools/ToolState';
import type { PanelGroup } from '../group/PanelGroup';
import type { PanelContent } from './PanelContent';

/** One panel: `content` is what it says, `design` is how it looks. */
export interface Panel {
    id: string;
    name: string;
    display: boolean;
    /** the dock's Next cue and Clear all skip a locked panel (it is only ever taken on or off by its own Live button); absent: not locked */
    locked?: boolean;
    /** seconds until it hides itself again; 0 for never */
    autoHide: number;
    /** ms epoch when it was last taken live; tools measure from it */
    shownAt: number | null;
    toolState: ToolState;
    /** which preset or saved design the panel uses (its own copy is in `design`); null when it matches neither */
    designRef: DesignRef | null;
    /** set when the panel belongs to a group (see PanelGroup); only then can its design attach to another panel */
    group?: PanelGroup;
    content: PanelContent;
    design: Design;
}
