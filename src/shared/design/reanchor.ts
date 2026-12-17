import { ANCHORS } from './ANCHORS';
import type { Anchor } from './Anchor';
import type { DesignLayout } from './DesignLayout';

/**
 * Change a layout's anchor while keeping the panel at the same distance inside the frame edge.
 * Offsets are screen-direction (positive = right / down), so moving between opposite edges flips
 * the sign, and moving to or from the middle row/column resets that axis to 0.
 */
export function reanchor<L extends Pick<DesignLayout, 'anchor' | 'offsetX' | 'offsetY'>>(layout: L, anchor: Anchor): L {
    const from = ANCHORS.indexOf(layout.anchor);
    const to = ANCHORS.indexOf(anchor);
    if (to < 0) return layout;
    const axis = (a: number, b: number, v: number) => (a === b ? v : a === 1 || b === 1 ? 0 : -v);
    const out = { ...layout, anchor };
    if (from >= 0) {
        out.offsetX = axis(from % 3, to % 3, layout.offsetX) || 0;
        out.offsetY = axis(Math.floor(from / 3), Math.floor(to / 3), layout.offsetY) || 0;
    }
    return out;
}
