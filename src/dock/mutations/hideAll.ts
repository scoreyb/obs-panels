import type { AppState } from '../../shared/model/AppState';
import { setDisplay } from '../../shared/model/setDisplay';

export function hideAll(state: AppState): void {
    state.panels.forEach((p) => setDisplay(p, false));
}
