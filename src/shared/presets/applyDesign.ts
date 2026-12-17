import type { Design } from '../design/Design';
import type { DesignRef } from '../designref/DesignRef';
import type { Panel } from '../model/Panel';
import { normalizeTickerEntries } from '../ticker/normalizeTickerEntries';
import { withTickerEntries } from '../ticker/withTickerEntries';
import { GENERIC_SAMPLE } from './GENERIC_SAMPLE';
import type { PanelContent } from '../model/PanelContent';
import type { SampleContent } from './SampleContent';

const isEmpty = (v: unknown): boolean => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/**
 * Replace a panel's design. The panel's own content is kept; content fields the design needs (a ticker's items,
 * a badge label) are filled from the sample only when they are empty. Mutates and returns the panel.
 */
export function applyDesign(panel: Panel, design: Design, sample: SampleContent = GENERIC_SAMPLE, ref: DesignRef | null = null): Panel {
    // a panel that is attached to another member of its group stays attached when its look changes
    const attach = panel.design?.layout?.attach;
    panel.design = structuredClone(design);
    if (attach) panel.design.layout.attach = { ...attach };
    panel.designRef = ref;
    panel.content = panel.content || ({} as PanelContent);
    const content = panel.content as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(sample)) {
        if (k === 'tickerEntries' || k === 'tickerItems') continue;
        if (k === 'params') {
            // sample values fill in only the parameters the panel has no value for
            panel.content.params = { ...(v as object), ...(panel.content.params || {}) };
            continue;
        }
        if (isEmpty(v)) continue;
        if (isEmpty(content[k])) content[k] = structuredClone(v);
    }
    // the ticker's entries come from the sample only when the panel has none
    if (!Array.isArray(content.tickerEntries) || !content.tickerEntries.length) {
        const entries = normalizeTickerEntries(sample.tickerEntries, sample.tickerItems);
        if (entries.length) withTickerEntries(panel.content, entries);
    }
    return panel;
}
