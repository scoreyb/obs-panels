import type { GroupEntry } from '../group/GroupEntry';
import { normalizeGroupEntry } from '../group/normalizeGroupEntry';
import type { LibraryEntry } from './LibraryEntry';
import type { Panel } from './Panel';
import { newId } from './newId';
import { normalizeLibraryEntry } from './normalizeLibraryEntry';
import { normalizePanel } from './normalizePanel';

/**
 * Parse a backup document: { panels, designs, groups } with fresh ids (and panels hidden). Panels of a group keep belonging
 * together: they get new instance ids and point at the new ids of their saved groups. Throws on invalid JSON.
 */
export function parseImportAll(text: string): { panels: Panel[]; designs: LibraryEntry[]; groups: GroupEntry[] } {
    const data = JSON.parse(text);
    const panels = Array.isArray(data) ? data : data && data.panels;
    const designs: unknown[] = data && !Array.isArray(data) && Array.isArray(data.designs) ? data.designs : [];
    const groups: unknown[] = data && !Array.isArray(data) && Array.isArray(data.groups) ? data.groups : [];
    if (!Array.isArray(panels) && !designs.length && !groups.length) throw new Error('No panels found in the pasted JSON');
    const groupIds = new Map<string, string>();
    const newGroups = groups.map((g) => {
        const entry = normalizeGroupEntry(g);
        const id = newId() + groupIds.size;
        groupIds.set(entry.id, id);
        return { ...entry, id };
    });
    const instances = new Map<string, string>();
    return {
        panels: (Array.isArray(panels) ? panels : []).map((p) => {
            const panel: Panel = { ...normalizePanel(p), id: newId(), display: false, shownAt: null };
            if (panel.group) {
                if (!instances.has(panel.group.instanceId)) instances.set(panel.group.instanceId, newId() + instances.size);
                const ref = panel.group.groupRef;
                panel.group = { ...panel.group, instanceId: instances.get(panel.group.instanceId)!, groupRef: ref.kind === 'custom' ? { kind: 'custom', id: groupIds.get(ref.id) ?? ref.id } : ref };
            }
            return panel;
        }),
        designs: designs.map((d) => ({ ...normalizeLibraryEntry(d), id: newId() })),
        groups: newGroups,
    };
}
