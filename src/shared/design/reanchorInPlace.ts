import { ANCHORS } from './ANCHORS';
import type { Anchor } from './Anchor';
import type { DesignLayout } from './DesignLayout';
import { FRAME } from './FRAME';
import type { PanelBoxInFrame } from './PanelBoxInFrame';

const round = (v: number) => Math.round(v * 100) / 100 || 0;

/**
 * Change a layout's anchor and set the offsets so that the panel, which is at `box` now, stays exactly where it is.
 * (The panel sits in the safe area: at its start, centred or at its end of each axis, then moves by the offset.)
 */
export function reanchorInPlace<L extends Pick<DesignLayout, 'anchor' | 'offsetX' | 'offsetY' | 'safeMargin'>>(layout: L, anchor: Anchor, box: PanelBoxInFrame): L {
    const i = ANCHORS.indexOf(anchor);
    if (i < 0) return layout;
    const sx = (FRAME.width * layout.safeMargin) / 100;
    const sy = (FRAME.height * layout.safeMargin) / 100;
    const place = (index: number, start: number, end: number, size: number) => (index === 0 ? start : index === 1 ? start + (end - start - size) / 2 : end - size);
    return {
        ...layout,
        anchor,
        offsetX: round(box.x - place(i % 3, sx, FRAME.width - sx, box.w)),
        offsetY: round(box.y - place(Math.floor(i / 3), sy, FRAME.height - sy, box.h)),
    };
}
