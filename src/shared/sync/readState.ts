import type { AppState } from '../model/AppState';
import { normalizeState } from '../model/normalizeState';
import { isObj } from '../validate/isObj';
import { carryDesign } from './carryDesign';
import { carryUnknown } from './carryUnknown';

/**
 * Read a stored or received state document: normalised like normalizeState(), but fields this build does not
 * know (on the state, its panels, designs and library entries) are kept, so writing the state back does not
 * lose what a newer build added. Panels in the old v2 shape are migrated and not carried.
 */
export function readState(raw: unknown): AppState {
    const state = normalizeState(raw);
    if (!isObj(raw)) return state;
    carryUnknown(raw, state);

    const rawPanels = new Map<string, Record<string, unknown>>();
    for (const p of Array.isArray(raw.panels) ? raw.panels : []) if (isObj(p) && typeof p.id === 'string' && !rawPanels.has(p.id)) rawPanels.set(p.id, p);
    for (const panel of state.panels) {
        const rp = rawPanels.get(panel.id);
        if (!rp || !isObj(rp.design)) continue; // not there, or a v2 panel that was migrated
        carryUnknown(rp, panel);
        carryUnknown(rp.content, panel.content);
        carryDesign(rp.design, panel.design);
    }

    const rawDesigns = new Map<string, Record<string, unknown>>();
    for (const d of Array.isArray(raw.designs) ? raw.designs : []) if (isObj(d) && typeof d.id === 'string' && !rawDesigns.has(d.id)) rawDesigns.set(d.id, d);
    for (const entry of state.designs) {
        const rd = rawDesigns.get(entry.id);
        if (!rd) continue;
        carryUnknown(rd, entry);
        carryDesign(rd.design, entry.design);
        if (entry.sampleContent) carryUnknown(rd.sampleContent, entry.sampleContent);
    }
    return state;
}
