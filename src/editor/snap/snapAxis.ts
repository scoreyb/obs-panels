import type { SnapAxisResult } from './SnapAxisResult';
import type { SnapTarget } from './SnapTarget';

/**
 * Snap one axis. `offset` is the desired (unsnapped) offset, `base` the panel start along the axis with offset 0,
 * `size` its size. Returns null when nothing is in range.
 */
export function snapAxis(offset: number, base: number, size: number, targets: SnapTarget[], threshold: number): SnapAxisResult | null {
    const lo = base + offset;
    const edges = [lo, lo + size / 2, lo + size];
    let best: number | null = null;
    for (const t of targets) {
        for (const e of edges) {
            const d = t.value - e;
            if (Math.abs(d) <= threshold && (best === null || Math.abs(d) < Math.abs(best))) best = d;
        }
    }
    if (best === null) return null;
    const snapped = Math.round((offset + best) * 100) / 100;
    const nlo = base + snapped;
    const nedges = [nlo, nlo + size / 2, nlo + size];
    const seen = new Set<number>();
    const guides: SnapTarget[] = [];
    for (const t of targets) {
        if (nedges.some((e) => Math.abs(e - t.value) < 0.51) && !seen.has(t.value)) {
            seen.add(t.value);
            guides.push(t.ghost ? { value: t.value, kind: t.kind, ghost: t.ghost } : { value: t.value, kind: t.kind });
        }
    }
    return { offset: snapped, guides };
}
