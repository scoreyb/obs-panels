import type { AppState } from '../../shared/model/AppState';
import { cueAfter } from '../../shared/cue/cueAfter';
import { nextCueIndex } from '../../shared/cue/nextCueIndex';
import { setDisplay } from '../../shared/model/setDisplay';

/** Show the next panel in list order and hide all others (a simple cue list). Locked panels are skipped: never cued, never hidden. */
export function cueNext(state: AppState): void {
    const i = nextCueIndex(state.panels, state.cue);
    if (i < 0) return;
    state.panels.forEach((p, idx) => { if (!p.locked) setDisplay(p, idx === i); });
    state.cue = cueAfter(i, state.panels.length);
}
