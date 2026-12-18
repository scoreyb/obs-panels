import { nextCueIndex } from '../../shared/cue/nextCueIndex';
import type { Panel } from '../../shared/model/Panel';

/** What the on-air section says: live and locked counts, the next cue (-1: none) and whether Clear all would do anything. */
export function onAirSummary(panels: Panel[], cue: unknown): { total: number; live: number; locked: number; next: number; clearable: boolean } {
    return {
        total: panels.length,
        live: panels.filter((p) => p.display).length,
        locked: panels.filter((p) => p.locked).length,
        next: nextCueIndex(panels, cue),
        clearable: panels.some((p) => p.display && !p.locked),
    };
}
