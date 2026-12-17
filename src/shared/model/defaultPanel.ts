import { getPreset } from '../presets/getPreset';
import type { Panel } from './Panel';
import { deriveName } from './deriveName';
import { newId } from './newId';
import { normalizeContentFor } from './normalizeContentFor';

/** A new panel using a preset's design and sample content (Classic unless told otherwise). */
export function defaultPanel(presetId = 'classic'): Panel {
    const preset = getPreset(presetId);
    const design = structuredClone(preset.design);
    const content = normalizeContentFor(design, preset.sampleContent);
    return { id: newId(), name: deriveName(design, content), display: false, autoHide: 0, shownAt: null, toolState: {}, designRef: { kind: 'preset', id: preset.id }, content, design };
}
