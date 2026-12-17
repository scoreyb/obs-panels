import { normalizeDesign } from '../design/normalizeDesign';
import { GENERIC_SAMPLE } from '../presets/GENERIC_SAMPLE';
import type { LibraryEntry } from './LibraryEntry';
import type { Panel } from './Panel';
import { deriveName } from './deriveName';
import { newId } from './newId';
import { normalizeContentFor } from './normalizeContentFor';

/** A new panel from a saved design (the library), with generic sample content. */
export function panelFromDesign(entry: Pick<LibraryEntry, 'design' | 'name'> & Partial<Pick<LibraryEntry, 'sampleContent' | 'id'>>): Panel {
    const design = normalizeDesign({ ...entry.design, presetId: null });
    const content = normalizeContentFor(design, entry.sampleContent || GENERIC_SAMPLE);
    return { id: newId(), name: entry.name || deriveName(design, content), display: false, autoHide: 0, shownAt: null, toolState: {}, designRef: entry.id ? { kind: 'custom', id: entry.id } : null, content, design };
}
