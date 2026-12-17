import type { Design } from '../design/Design';
import type { Panel } from '../model/Panel';
import { GENERIC_SAMPLE } from './GENERIC_SAMPLE';
import type { PanelContent } from '../model/PanelContent';
import type { SampleContent } from './SampleContent';

const isEmpty = (v: unknown): boolean => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/**
 * Replace a panel's design. The panel's own content is kept; content fields the design needs (a ticker's items,
 * a badge label) are filled from the sample only when they are empty. Mutates and returns the panel.
 */
export function applyDesign(panel: Panel, design: Design, sample: SampleContent = GENERIC_SAMPLE): Panel {
    panel.design = structuredClone(design);
    panel.content = panel.content || ({} as PanelContent);
    const content = panel.content as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(sample)) {
        if (k === 'params') {
            // sample values fill in only the parameters the panel has no value for
            panel.content.params = { ...(v as object), ...(panel.content.params || {}) };
            continue;
        }
        if (isEmpty(v)) continue;
        if (isEmpty(content[k])) content[k] = structuredClone(v);
    }
    return panel;
}
