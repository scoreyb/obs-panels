// The .obspanel design file: one design plus sample content, as JSON.
//   { format: 'obs-panels/design', version: 4, name, design, sampleContent }
// Version 4 adds design.params and sampleContent.params; version 3 files are still read.
// Everything coming in is passed through the same normalisers as saved state (SVG guard included).

import { normalizeContentFor, normalizeLibraryEntry, newId } from './model.js';
import { normalizeDesign } from './design.js';

export const DESIGN_FORMAT = 'obs-panels/design';

export function exportDesignFile({ name, design, sampleContent }) {
    return JSON.stringify({ format: DESIGN_FORMAT, version: 4, name: name || 'Untitled design', design, sampleContent: sampleContent || {} }, null, 2);
}

/** Returns { name, design, sampleContent } (normalised). Throws a readable Error for anything else. */
export function parseDesignFile(text) {
    let data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        throw new Error('That is not valid JSON');
    }
    if (!data || typeof data !== 'object' || data.format !== DESIGN_FORMAT) throw new Error('Not an OBS Panels design file');
    if (typeof data.version !== 'number' || data.version > 4) throw new Error('This design file was made by a newer version');
    if (!data.design || typeof data.design !== 'object') throw new Error('The design file has no design');
    const design = normalizeDesign({ ...data.design, presetId: null });
    return {
        name: typeof data.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 100) : 'Imported design',
        design,
        sampleContent: normalizeContentFor(design, data.sampleContent),
    };
}

/** A library entry for a parsed design file. */
export function libraryEntryFromFile(parsed) {
    return normalizeLibraryEntry({ id: newId(), name: parsed.name, design: parsed.design, sampleContent: parsed.sampleContent, createdAt: Date.now() });
}
