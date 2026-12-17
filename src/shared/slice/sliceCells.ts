import type { SliceCapSizes } from './SliceCapSizes';
import type { SliceCell } from './SliceCell';
import type { SlicePct } from './SlicePct';
import type { ViewBox } from './ViewBox';

/**
 * The (up to nine) cells of a sliced SVG: where each goes in the box and which part of the source
 * viewBox it shows. Empty rows/columns are left out. `overlap` (px) lets a cell run under its right/bottom
 * neighbour, which hides the hairline seams anti-aliasing leaves between cells.
 */
export function sliceCells(W: number, H: number, caps: SliceCapSizes, vb: ViewBox, pct: SlicePct, overlap = 0): SliceCell[] {
    const xs = [0, caps.l, W - caps.r, W];
    const ys = [0, caps.t, H - caps.b, H];
    const sxs = [vb.x, vb.x + (pct.left / 100) * vb.w, vb.x + vb.w - (pct.right / 100) * vb.w, vb.x + vb.w];
    const sys = [vb.y, vb.y + (pct.top / 100) * vb.h, vb.y + vb.h - (pct.bottom / 100) * vb.h, vb.y + vb.h];
    const cells: SliceCell[] = [];
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
            const w = xs[col + 1] - xs[col];
            const h = ys[row + 1] - ys[row];
            const sw = sxs[col + 1] - sxs[col];
            const sh = sys[row + 1] - sys[row];
            if (w <= 0.01 || h <= 0.01 || sw <= 0 || sh <= 0) continue;
            const ox = col < 2 ? overlap : 0;
            const oy = row < 2 ? overlap : 0;
            cells.push({ col, row, x: xs[col], y: ys[row], width: w + ox, height: h + oy, viewBox: [sxs[col], sys[row], sw + (ox * sw) / w, sh + (oy * sh) / h] });
        }
    }
    return cells;
}
