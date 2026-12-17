import type { AppState } from './AppState';
import { STATE_SCHEMA } from './STATE_SCHEMA';
import { emptyState } from './emptyState';
import { normalizeLibraryEntry } from './normalizeLibraryEntry';
import { normalizePanel } from './normalizePanel';

export function normalizeState(raw?: unknown): AppState {
    if (!raw || typeof raw !== 'object') return emptyState();
    const r = raw as Record<string, unknown>;
    const seen = new Set<string>();
    const panels = (Array.isArray(r.panels) ? r.panels : []).map(normalizePanel).filter((p) => {
        if (seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
    });
    const seenDesigns = new Set<string>();
    const designs = (Array.isArray(r.designs) ? r.designs : []).slice(0, 200).map(normalizeLibraryEntry).filter((d) => {
        if (seenDesigns.has(d.id)) return false;
        seenDesigns.add(d.id);
        return true;
    });
    return {
        // never lower than what was read: a state written by a newer build keeps its schema
        schema: typeof r.schema === 'number' && Number.isInteger(r.schema) && r.schema > STATE_SCHEMA ? r.schema : STATE_SCHEMA,
        rev: typeof r.rev === 'number' && Number.isFinite(r.rev) ? r.rev : 0,
        cue: Number.isInteger(r.cue) && (r.cue as number) >= 0 ? (r.cue as number) : 0,
        panels,
        designs,
    };
}
