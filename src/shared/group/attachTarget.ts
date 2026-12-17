import type { Panel } from '../model/Panel';
import { groupMates } from './groupMates';

/** The panel `panel` is attached to (the member of its group instance named by its attachment), or null. */
export function attachTarget(panels: Panel[], panel: Panel): Panel | null {
    const to = panel.design.layout.attach?.to;
    return (to && groupMates(panels, panel).find((p) => p.group?.memberId === to)) || null;
}
