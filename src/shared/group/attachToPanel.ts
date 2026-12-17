import type { Design } from '../design/Design';
import type { AppState } from '../model/AppState';
import { newId } from '../model/newId';
import type { GroupMember } from './GroupMember';

/**
 * A panel attached itself (in the editor) to another dock panel. Both become members of one group instance: when the target has
 * no group, a new saved group holds the two. Returns `design` with its attachment pointing at the target's member id.
 * Mutates the state (the panel's group, the group entry); the caller stores the returned design on the panel.
 */
export function attachToPanel(state: AppState, panelId: string, targetId: string, design: Design): Design {
    const panel = state.panels.find((p) => p.id === panelId);
    const target = state.panels.find((p) => p.id === targetId);
    const attach = design.layout.attach;
    if (!panel || !target || panel === target || !attach) return design;
    if (!target.group) {
        const entry = { id: newId(), name: target.name + ' + ' + panel.name, members: [] as GroupMember[], createdAt: Date.now() };
        const instanceId = newId();
        const member = (p: typeof panel, memberId: string): GroupMember => ({ memberId, name: p.name, design: structuredClone(p.design), sampleContent: structuredClone(p.content) });
        target.group = { instanceId, groupRef: { kind: 'custom', id: entry.id }, memberId: 'm1' };
        entry.members.push(member(target, 'm1'));
        panel.group = { instanceId, groupRef: { kind: 'custom', id: entry.id }, memberId: 'm2' };
        state.groups.push(entry);
    } else {
        const used = new Set(state.panels.filter((p) => p.group?.instanceId === target.group!.instanceId).map((p) => p.group!.memberId));
        let n = used.size + 1;
        while (used.has('m' + n)) n++;
        panel.group = { instanceId: target.group.instanceId, groupRef: { ...target.group.groupRef }, memberId: 'm' + n };
    }
    const out = structuredClone(design);
    out.layout.attach = { ...attach, to: target.group!.memberId };
    // the saved group learns about the panel's design too
    const entry = state.groups.find((g) => panel.group!.groupRef.kind === 'custom' && g.id === panel.group!.groupRef.id);
    const m = entry?.members.find((x) => x.memberId === panel.group!.memberId);
    if (m) {
        m.design = structuredClone(out);
        m.sampleContent = structuredClone(panel.content);
    } else if (entry) entry.members.push({ memberId: panel.group!.memberId, name: panel.name, design: structuredClone(out), sampleContent: structuredClone(panel.content) });
    return out;
}
