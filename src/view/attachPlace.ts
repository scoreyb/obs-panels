import type { AttachPlacement } from '../shared/layout/AttachPlacement';
import type { Panel } from '../shared/model/Panel';

/**
 * What a panel's `place` prop should be: absent for a panel that is not attached (or whose target is missing: it keeps its own
 * offset), null while the group layout has not measured it yet (it stays invisible meanwhile), else its translate.
 */
export function attachPlace(panel: Panel, placements: Map<string, AttachPlacement>): { x: number; y: number } | null | undefined {
    if (!panel.group || !panel.design.layout.attach) return undefined;
    const p = placements.get(panel.id);
    if (!p) return null;
    return p.attached ? p.translate : undefined;
}
