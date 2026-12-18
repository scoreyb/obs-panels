import type { AppState } from '../../shared/model/AppState';
import { setDisplay } from '../../shared/model/setDisplay';

/** Clear all: every panel that is not locked goes off air. */
export function hideAll(state: AppState): void {
    state.panels.forEach((p) => { if (!p.locked) setDisplay(p, false); });
}
