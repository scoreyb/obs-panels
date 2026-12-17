import type { Nat } from './Nat';
import type { SliceCapSizes } from './SliceCapSizes';
import type { SlicePct } from './SlicePct';

// Pure helpers for 9-slice backgrounds (no DOM, so they run in node tests).
// A source (image or SVG) of size nat = {w, h} is cut by pct = {top, right, bottom, left} (percent of
// the source). The four edge bands keep their aspect ratio: the left/right caps scale with the box
// height and the top/bottom caps with the box width. Only the middle stretches.

/**
 * Rendered cap sizes in px for a box of W x H. Left/right caps scale with the height, but only up to `maxH`
 * (the designed height x 1.25): a box that grows past that keeps fixed caps and only its middle stretches, so
 * the caps cannot balloon and squeeze the text. Each cap is also at most 25% of the box, so text keeps at
 * least half of the width.
 */
export function sliceCaps(W: number, H: number, nat: Nat, pct: SlicePct, maxH = Infinity): SliceCapSizes {
    const sx = Math.min(H, maxH) / nat.h;
    const sy = W / nat.w;
    let l = (pct.left / 100) * nat.w * sx;
    let r = (pct.right / 100) * nat.w * sx;
    let t = (pct.top / 100) * nat.h * sy;
    let b = (pct.bottom / 100) * nat.h * sy;
    l = Math.min(l, W / 4);
    r = Math.min(r, W / 4);
    t = Math.min(t, H / 4);
    b = Math.min(b, H / 4);
    return { l, r, t, b };
}
