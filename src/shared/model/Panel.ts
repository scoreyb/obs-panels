import type { Design } from '../design/Design';
import type { ToolState } from '../../tools/ToolState';
import type { PanelContent } from './PanelContent';

/** One panel: `content` is what it says, `design` is how it looks. */
export interface Panel {
    id: string;
    name: string;
    display: boolean;
    /** seconds until it hides itself again; 0 for never */
    autoHide: number;
    /** ms epoch when it was last taken live; tools measure from it */
    shownAt: number | null;
    toolState: ToolState;
    content: PanelContent;
    design: Design;
}
