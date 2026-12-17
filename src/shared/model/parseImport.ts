import type { Panel } from './Panel';
import { parseImportAll } from './parseImportAll';

/** Panels only (kept for callers that don't care about the design library). */
export function parseImport(text: string): Panel[] {
    const { panels } = parseImportAll(text);
    if (!panels.length) throw new Error('No panels found in the pasted JSON');
    return panels;
}
