import type { ViewBox } from './ViewBox';

/** The source box of an SVG markup string: its viewBox, else width/height, else 100 x 100. */
export function svgViewBox(markup: string): ViewBox {
    const head = /<svg\b[^>]*>/i.exec(markup);
    const tag = head ? head[0] : '';
    const vb = /viewBox\s*=\s*["']\s*([-\d.eE]+)[\s,]+([-\d.eE]+)[\s,]+([-\d.eE]+)[\s,]+([-\d.eE]+)\s*["']/i.exec(tag);
    if (vb && +vb[3] > 0 && +vb[4] > 0) return { x: +vb[1], y: +vb[2], w: +vb[3], h: +vb[4] };
    const w = /\swidth\s*=\s*["']?([\d.]+)/i.exec(tag);
    const h = /\sheight\s*=\s*["']?([\d.]+)/i.exec(tag);
    if (w && h && +w[1] > 0 && +h[1] > 0) return { x: 0, y: 0, w: +w[1], h: +h[1] };
    return { x: 0, y: 0, w: 100, h: 100 };
}
