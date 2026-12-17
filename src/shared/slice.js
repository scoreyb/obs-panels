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
export function sliceCaps(W, H, nat, pct, maxH = Infinity) {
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

/** Inverse of sliceCaps for one edge: the percentage that makes a cap `px` wide. */
export function pctFromCap(edge, px, W, H, nat) {
    const v = edge === 'left' || edge === 'right' ? (px / ((H / nat.h) * nat.w)) * 100 : (px / ((W / nat.w) * nat.h)) * 100;
    return Math.max(0, Math.min(49, v));
}

/**
 * The (up to nine) cells of a sliced SVG: where each goes in the box and which part of the source
 * viewBox it shows. Empty rows/columns are left out. `overlap` (px) lets a cell run under its right/bottom
 * neighbour, which hides the hairline seams anti-aliasing leaves between cells.
 */
export function sliceCells(W, H, caps, vb, pct, overlap = 0) {
    const xs = [0, caps.l, W - caps.r, W];
    const ys = [0, caps.t, H - caps.b, H];
    const sxs = [vb.x, vb.x + (pct.left / 100) * vb.w, vb.x + vb.w - (pct.right / 100) * vb.w, vb.x + vb.w];
    const sys = [vb.y, vb.y + (pct.top / 100) * vb.h, vb.y + vb.h - (pct.bottom / 100) * vb.h, vb.y + vb.h];
    const cells = [];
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

/**
 * Give every id in an SVG markup string a prefix, and rewrite what points at those ids: url(#id),
 * href="#id" and SMIL begin/end timing references ("id.end"). Lets several copies of one SVG share a page.
 */
export function prefixSvgIds(markup, prefix) {
    const ids = new Set();
    for (const m of markup.matchAll(/\sid\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) ids.add(m[1] ?? m[2]);
    if (!ids.size) return markup;
    let out = markup.replace(/(\sid\s*=\s*)(["'])([^"']*)\2/g, (m, a, q, v) => `${a}${q}${prefix}${v}${q}`);
    out = out.replace(/url\(\s*(['"]?)#([^)'"\s]+)\1\s*\)/g, (m, q, id) => (ids.has(id) ? `url(${q}#${prefix}${id}${q})` : m));
    out = out.replace(/((?:xlink:)?href\s*=\s*)(["'])#([^"']*)\2/g, (m, a, q, id) => (ids.has(id) ? `${a}${q}#${prefix}${id}${q}` : m));
    out = out.replace(/(\s(?:begin|end)\s*=\s*)(["'])([^"']*)\2/g, (m, a, q, v) => `${a}${q}${v.replace(/(^|;\s*)([A-Za-z_][\w-]*)\./g, (mm, pre, id) => (ids.has(id) ? `${pre}${prefix}${id}.` : mm))}${q}`);
    return out;
}

/** The source box of an SVG markup string: its viewBox, else width/height, else 100 x 100. */
export function svgViewBox(markup) {
    const head = /<svg\b[^>]*>/i.exec(markup);
    const tag = head ? head[0] : '';
    const vb = /viewBox\s*=\s*["']\s*([-\d.eE]+)[\s,]+([-\d.eE]+)[\s,]+([-\d.eE]+)[\s,]+([-\d.eE]+)\s*["']/i.exec(tag);
    if (vb && +vb[3] > 0 && +vb[4] > 0) return { x: +vb[1], y: +vb[2], w: +vb[3], h: +vb[4] };
    const w = /\swidth\s*=\s*["']?([\d.]+)/i.exec(tag);
    const h = /\sheight\s*=\s*["']?([\d.]+)/i.exec(tag);
    if (w && h && +w[1] > 0 && +h[1] > 0) return { x: 0, y: 0, w: +w[1], h: +h[1] };
    return { x: 0, y: 0, w: 100, h: 100 };
}
