import type { AppState } from '../model/AppState';
import { setDisplay } from '../model/setDisplay';
import type { Panel } from '../model/Panel';

/** `panel` has just gone on air: the other panels of its group instance in the same slot come off air (with their exit animation), unless they are locked: a locked panel stays on. */
export function hideSlotMates(state: AppState, panel: Panel): void {
    const g = panel.group;
    if (!g?.slot) return;
    for (const p of state.panels) if (p !== panel && p.display && !p.locked && p.group?.instanceId === g.instanceId && p.group.slot === g.slot) setDisplay(p, false);
}
