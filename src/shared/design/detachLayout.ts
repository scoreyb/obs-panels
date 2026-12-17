import type { DesignLayout } from './DesignLayout';
import type { PanelBoxInFrame } from './PanelBoxInFrame';
import { nearestAnchor } from './nearestAnchor';
import { reanchorInPlace } from './reanchorInPlace';

/**
 * The layout without its attachment, set so that the panel, which is at `box` now, stays exactly there (anchor and offsets are
 * worked out from the box). Without a box the attachment is simply dropped.
 */
export function detachLayout(layout: DesignLayout, box: PanelBoxInFrame | null | undefined): DesignLayout {
    const { attach, ...rest } = layout;
    if (!attach || !box) return rest;
    const keepAnchor = layout.kind === 'ticker' || layout.kind === 'fullframe';
    return reanchorInPlace(rest, keepAnchor ? layout.anchor : nearestAnchor(box.x + box.w / 2, box.y + box.h / 2), box);
}
