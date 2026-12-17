import type { Panel } from '../model/Panel';
import { applyDesign } from './applyDesign';
import { getPreset } from './getPreset';

/**
 * Replace a panel's design with a preset's. The panel's own content is kept; content fields the preset
 * needs (a ticker's items, a badge label) are filled from the preset's sample only when they are empty.
 * Mutates and returns the panel.
 */
export function applyPreset(panel: Panel, id: string): Panel {
    const preset = getPreset(id);
    return applyDesign(panel, preset.design, preset.sampleContent, { kind: 'preset', id: preset.id });
}
