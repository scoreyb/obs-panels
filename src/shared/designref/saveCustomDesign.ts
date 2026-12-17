import type { Design } from '../design/Design';
import type { AppState } from '../model/AppState';
import type { PanelContent } from '../model/PanelContent';
import { newId } from '../model/newId';
import { normalizeLibraryEntry } from '../model/normalizeLibraryEntry';
import type { SavedCustomDesign } from './SavedCustomDesign';
import { adoptDesign } from './adoptDesign';
import { panelsUsing } from './panelsUsing';

/**
 * Save a design to the library. With an `id` that exists, that entry is updated (keeping its name unless `name` is given) and every
 * panel that references it gets the new design; otherwise a new entry is made. Mutates the state.
 */
export function saveCustomDesign(state: AppState, input: { id?: string | null; name?: string; design: Design; sampleContent: PanelContent | null }): SavedCustomDesign {
    const entry = input.id ? state.designs.find((d) => d.id === input.id) : undefined;
    const next = normalizeLibraryEntry({ id: entry?.id ?? newId(), name: input.name || entry?.name, design: input.design, sampleContent: input.sampleContent, createdAt: entry?.createdAt ?? Date.now() });
    if (entry) Object.assign(entry, { name: next.name, design: next.design, sampleContent: next.sampleContent });
    else state.designs.push(next);
    const id = entry?.id ?? next.id;
    const users = entry ? panelsUsing(state.panels, { kind: 'custom', id }) : [];
    for (const p of users) adoptDesign(p, next.design, { kind: 'custom', id });
    return { id, updated: users.length };
}
