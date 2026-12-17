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
        if (!panel.group) delete panel.group;
        carryUnknown(rp.content, panel.content);
        if (panel.designRef) carryUnknown(rp.designRef, panel.designRef);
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

    const rawGroups = new Map<string, Record<string, unknown>>();
    for (const g of Array.isArray(raw.groups) ? raw.groups : []) if (isObj(g) && typeof g.id === 'string' && !rawGroups.has(g.id)) rawGroups.set(g.id, g);
    for (const group of state.groups) {
        const rg = rawGroups.get(group.id);
        if (!rg) continue;
        carryUnknown(rg, group);
        const rawMembers = new Map<string, Record<string, unknown>>();
        for (const m of Array.isArray(rg.members) ? rg.members : []) if (isObj(m) && typeof m.memberId === 'string') rawMembers.set(m.memberId, m);
        for (const member of group.members) {
            const rm = rawMembers.get(member.memberId);
            if (!rm) continue;
            carryUnknown(rm, member);
            carryDesign(rm.design, member.design);
            if (member.sampleContent) carryUnknown(rm.sampleContent, member.sampleContent);
        }
    }
    return state;
}
