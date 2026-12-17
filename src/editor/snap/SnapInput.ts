import type { SnapTarget } from './SnapTarget';

export interface SnapInput {
    /** desired offset */
    offset: { x: number; y: number };
    /** panel top-left with zero offset */
    base: { x: number; y: number };
    size: { w: number; h: number };
    /** safe margins in frame px */
    safe: { x: number; y: number };
    /** in frame px (screen threshold / stage scale) */
    threshold: number;
    /** extra lines to snap to (the ghosts' edges and centres) */
    ghosts?: { x: SnapTarget[]; y: SnapTarget[] };
    shift?: boolean;
    snap?: boolean;
    grid?: number;
    frame?: { width: number; height: number };
}
