// Snapping maths for dragging a panel on the stage. Pure functions (frame coordinates, 1920x1080).
//
// A panel's left/centre/right edges snap to X targets (screen edges, safe-area edges, centre),
// its top/middle/bottom edges to the Y targets. Axes are independent. When nothing is in range
// the offset falls back to an 8px grid; Shift disables both snapping and the grid.

export const FRAME = { width: 1920, height: 1080 };
export const LABELS = { edge: 'Edge', centre: 'Centre', safe: 'Safe area' };

/** Snap targets along one axis of length `len` with a safe margin of `safe` px. */
export function targetsFor(len, safe) {
    return [
        { value: 0, kind: 'edge' },
        { value: len, kind: 'edge' },
        { value: len / 2, kind: 'centre' },
        { value: safe, kind: 'safe' },
        { value: len - safe, kind: 'safe' },
    ];
}

/**
 * @param {number} offset  desired (unsnapped) offset along the axis
 * @param {number} base    panel start along the axis with offset 0
 * @param {number} size    panel size along the axis
 * @returns {{offset:number, guides:{value:number, kind:string}[]}|null}  null when nothing is in range
 */
export function snapAxis(offset, base, size, targets, threshold) {
    const lo = base + offset;
    const edges = [lo, lo + size / 2, lo + size];
    let best = null;
    for (const t of targets) {
        for (const e of edges) {
            const d = t.value - e;
            if (Math.abs(d) <= threshold && (!best || Math.abs(d) < Math.abs(best))) best = d;
        }
    }
    if (best === null) return null;
    const snapped = Math.round((offset + best) * 100) / 100;
    const nlo = base + snapped;
    const nedges = [nlo, nlo + size / 2, nlo + size];
    const seen = new Set();
    const guides = [];
    for (const t of targets) {
        if (nedges.some((e) => Math.abs(e - t.value) < 0.51) && !seen.has(t.value)) {
            seen.add(t.value);
            guides.push({ value: t.value, kind: t.kind });
        }
    }
    return { offset: snapped, guides };
}

/**
 * @param {{x:number,y:number}} offset   desired offset
 * @param {{x:number,y:number}} base     panel top-left with zero offset
 * @param {{w:number,h:number}} size
 * @param {{x:number,y:number}} safe     safe margins in frame px
 * @param threshold  in frame px (screen threshold / stage scale)
 * @returns {{x:number, y:number, guides:{axis:'x'|'y', value:number, kind:string}[]}}
 */
export function computeSnap({ offset, base, size, safe, threshold, shift = false, snap = true, grid = 8, frame = FRAME }) {
    const gridded = (v) => (shift ? Math.round(v) : Math.round(v / grid) * grid);
    const out = { x: gridded(offset.x), y: gridded(offset.y), guides: [] };
    if (shift || !snap) return out;
    const sx = snapAxis(offset.x, base.x, size.w, targetsFor(frame.width, safe.x), threshold);
    const sy = snapAxis(offset.y, base.y, size.h, targetsFor(frame.height, safe.y), threshold);
    if (sx) {
        out.x = sx.offset;
        out.guides.push(...sx.guides.map((g) => ({ axis: 'x', ...g })));
    }
    if (sy) {
        out.y = sy.offset;
        out.guides.push(...sy.guides.map((g) => ({ axis: 'y', ...g })));
    }
    return out;
}
