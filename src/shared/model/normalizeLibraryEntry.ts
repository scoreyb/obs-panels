import { normalizeDesign } from '../design/normalizeDesign';
import { num } from '../validate/num';
import type { LibraryEntry } from './LibraryEntry';
import { hasText } from './hasText';
import { newId } from './newId';
import { normalizeContentFor } from './normalizeContentFor';

/** Saved designs ("library"): { id, name, design, sampleContent, createdAt }. sampleContent is what the design was saved with (null: none). */
export function normalizeLibraryEntry(raw?: unknown): LibraryEntry {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const design = normalizeDesign({ ...((r.design as object) || {}), presetId: null });
    delete design.layout.attach;
    return {
        id: typeof r.id === 'string' && r.id ? r.id : newId(),
        name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 100) : 'Untitled design',
        design,
        sampleContent: hasText(r.sampleContent) ? normalizeContentFor(design, r.sampleContent) : null,
        createdAt: num(r.createdAt, Date.now(), 0, 8.64e15),
    };
}
