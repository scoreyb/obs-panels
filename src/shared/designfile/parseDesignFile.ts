import { normalizeDesign } from '../design/normalizeDesign';
import { normalizeContentFor } from '../model/normalizeContentFor';
import { GROUP_FORMAT } from './GROUP_FORMAT';
import { DESIGN_FORMAT } from './DESIGN_FORMAT';
import type { ParsedDesignFile } from './ParsedDesignFile';

/** Returns { name, design, sampleContent } (normalised). Throws a readable Error for anything else. */
export function parseDesignFile(text: string): ParsedDesignFile {
    let data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        throw new Error('That is not valid JSON');
    }
    if (data && typeof data === 'object' && data.format === GROUP_FORMAT) throw new Error('This is a group file: import it as a group');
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
