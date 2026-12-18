import type { Phase } from '../../shared/sync/Phase';

/** What the view shows of one panel right now. */
export interface Presented {
    phase: Phase;
    /** laid out as nothing, so what hangs from it sits at its own target (only group members have a layout to collapse) */
    collapsed: boolean;
    /** a group member: it keeps its place in the layout while it is off */
    grouped: boolean;
}
