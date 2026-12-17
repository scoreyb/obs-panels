// Snapping maths for dragging a panel on the stage. Pure functions (frame coordinates, 1920x1080).
//
// A panel's left/centre/right edges snap to X targets (screen edges, safe-area edges, centre),
// its top/middle/bottom edges to the Y targets. Axes are independent. When nothing is in range
// the offset falls back to an 8px grid; Shift disables both snapping and the grid.

import type { SnapTarget } from './SnapTarget';

/** Snap targets along one axis of length `len` with a safe margin of `safe` px. */
export function targetsFor(len: number, safe: number): SnapTarget[] {
    return [
        { value: 0, kind: 'edge' },
        { value: len, kind: 'edge' },
        { value: len / 2, kind: 'centre' },
        { value: safe, kind: 'safe' },
        { value: len - safe, kind: 'safe' },
    ];
}
