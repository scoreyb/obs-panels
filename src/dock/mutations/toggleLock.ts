import type { AppState } from '../../shared/model/AppState';
import { hideSlotMates } from '../../shared/group/hideSlotMates';

/**
 * Lock or unlock a panel (a locked one is skipped by Next cue and Clear all). Locking a panel that is on air takes its slot mates off air
 * in the same write, so the dock never shows as live a panel the view would suppress.
 */
export function toggleLock(state: AppState, id: string): void {
    const p = state.panels.find((x) => x.id === id);
    if (!p) return;
    if (p.locked) {
        delete p.locked;
        return;
    }
    p.locked = true;
    if (p.display) hideSlotMates(state, p);
}
