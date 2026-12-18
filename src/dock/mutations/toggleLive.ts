import type { AppState } from '../../shared/model/AppState';
import { setDisplay } from '../../shared/model/setDisplay';
import { slotHolder } from '../../shared/group/slotHolder';
import { hideSlotMates } from '../../shared/group/hideSlotMates';
import { cueAfter } from '../../shared/cue/cueAfter';

/** Tally: flip a panel; taking one live moves the cue to the panel after it. */
export function toggleLive(state: AppState, id: string): void {
    const i = state.panels.findIndex((p) => p.id === id);
    if (i < 0) return;
    // a locked panel holding the slot keeps this one off air: the Live button is disabled, and so is this
    if (!state.panels[i].display && slotHolder(state.panels, state.panels[i])) return;
    setDisplay(state.panels[i], !state.panels[i].display);
    if (state.panels[i].display) hideSlotMates(state, state.panels[i]);
    if (state.panels[i].display) state.cue = cueAfter(i, state.panels.length);
}
