import type { Panel } from '../model/Panel';

/** The locked panel that is on air in this panel's slot (another member of its group instance), which keeps the panel off air; null if none. */
export function slotHolder(panels: readonly Panel[], panel: Panel): Panel | null {
    const g = panel.group;
    if (!g?.slot) return null;
    return panels.find((p) => p.id !== panel.id && p.display && p.locked && p.group?.instanceId === g.instanceId && p.group.slot === g.slot) ?? null;
}
