import { MAX_PARAMS } from './MAX_PARAMS';
import type { Param } from './Param';
import { normalizeParam } from './normalizeParam';

/** The design's parameter list: valid, unique ids, at most MAX_PARAMS, every field clamped. */
export function normalizeParams(list: unknown): Param[] {
    const out: Param[] = [];
    const seen = new Set<string>();
    for (const raw of Array.isArray(list) ? list : []) {
        const p = normalizeParam(raw);
        if (!p || seen.has(p.id)) continue;
        seen.add(p.id);
        out.push(p);
        if (out.length >= MAX_PARAMS) break;
    }
    return out;
}
