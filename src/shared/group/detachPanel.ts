import type { PanelBoxInFrame } from '../design/PanelBoxInFrame';
import { detachLayout } from '../design/detachLayout';
import type { Panel } from '../model/Panel';

/** The panel keeps its group but is no longer attached: it stays where it is (`box`). Mutates the panel. */
export function detachPanel(panel: Panel, box: PanelBoxInFrame | null | undefined): Panel {
    panel.design.layout = detachLayout(panel.design.layout, box);
    return panel;
}
