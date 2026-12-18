// Cue list helpers. `state.cue` is the rundown position the search for the next cue starts from:
// the index right after the panel that was most recently cued or taken live.
import { slotHolder } from '../group/slotHolder';
import type { Panel } from '../model/Panel';

/** Index of the next panel that is not live, not locked and not held off air by a locked slot mate, searching from `cue` and wrapping round; -1 if there is none. */
export function nextCueIndex(panels: { id?: string; display: boolean; locked?: boolean; group?: Panel['group'] }[], cue: unknown): number {
    const n = panels.length;
    if (!n) return -1;
    const start = ((Number.isInteger(cue) ? (cue as number) : 0) % n + n) % n;
    for (let k = 0; k < n; k++) {
        const i = (start + k) % n;
        if (!panels[i].display && !panels[i].locked && !slotHolder(panels as Panel[], panels[i] as Panel)) return i;
    }
    return -1;
}
