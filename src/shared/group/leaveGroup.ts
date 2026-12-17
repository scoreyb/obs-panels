import type { PanelBoxInFrame } from '../design/PanelBoxInFrame';
import { detachLayout } from '../design/detachLayout';
import type { Panel } from '../model/Panel';

/** The panel stops belonging to its group; an attachment becomes an absolute position at `box` (dropped without one). Mutates the panel. */
export function leaveGroup(panel: Panel, box: PanelBoxInFrame | null | undefined): Panel {
    panel.design.layout = detachLayout(panel.design.layout, box);
    delete panel.group;
    return panel;
}
