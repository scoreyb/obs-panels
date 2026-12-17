import type { LibraryEntry } from './LibraryEntry';
import type { Panel } from './Panel';
import { newId } from './newId';
import { normalizeLibraryEntry } from './normalizeLibraryEntry';
import { normalizePanel } from './normalizePanel';

/** Parse a backup document: { panels, designs } with fresh ids (and panels hidden). Throws on invalid JSON. */
export function parseImportAll(text: string): { panels: Panel[]; designs: LibraryEntry[] } {
    const data = JSON.parse(text);
    const panels = Array.isArray(data) ? data : data && data.panels;
    const designs: unknown[] = data && !Array.isArray(data) && Array.isArray(data.designs) ? data.designs : [];
    if (!Array.isArray(panels) && !designs.length) throw new Error('No panels found in the pasted JSON');
    return {
        panels: (Array.isArray(panels) ? panels : []).map((p) => ({ ...normalizePanel(p), id: newId(), display: false, shownAt: null })),
        designs: designs.map((d) => ({ ...normalizeLibraryEntry(d), id: newId() })),
    };
}
