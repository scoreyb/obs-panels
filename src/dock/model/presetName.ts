import type { Panel } from '../../shared/model/Panel';
import { PRESETS } from '../../shared/presets/PRESETS';

/** The name of the preset a panel's design came from ("Custom" when it was edited into something else). */
export function presetName(panel: Panel): string {
    return (PRESETS.find((p) => p.id === panel.design.presetId) || { name: 'Custom' }).name;
}
