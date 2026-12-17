import type { Design } from '../design/Design';
import { PRESETS } from './PRESETS';

/**
 * Keep presetId only while a design still equals that preset (used after every edit).
 * Expects a normalised design; mutates and returns it.
 */
export function reconcilePresetId(design: Design): Design {
    const p = PRESETS.find((x) => x.id === design.presetId);
    if (!p || JSON.stringify({ ...design, presetId: null }) !== JSON.stringify({ ...p.design, presetId: null })) design.presetId = null;
    return design;
}
