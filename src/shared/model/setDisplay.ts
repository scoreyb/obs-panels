import type { Panel } from './Panel';

/**
 * Show or hide a panel. Going from hidden to shown records `shownAt` (ms epoch): tools such as a countdown
 * measure from it, and it syncs with the rest of the state so the dock and the view agree.
 */
export function setDisplay(panel: Panel, on: boolean, now = Date.now()): Panel {
    if (on && !panel.display) panel.shownAt = now;
    panel.display = on;
    return panel;
}
