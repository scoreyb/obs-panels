import type { Design } from '../design/Design';
import type { Panel } from '../model/Panel';
import { normalizeContentFor } from '../model/normalizeContentFor';
import type { DesignRef } from './DesignRef';

/**
 * Give a panel a design and its reference. The panel's content and settings values are kept (values of settings the design no
 * longer has are pruned, as normalising does). Mutates and returns the panel.
 */
export function adoptDesign(panel: Panel, design: Design, ref: DesignRef | null): Panel {
    panel.design = structuredClone(design);
    if (ref?.kind === 'custom') panel.design.presetId = null;
    panel.content = normalizeContentFor(panel.design, panel.content);
    panel.designRef = ref;
    return panel;
}
