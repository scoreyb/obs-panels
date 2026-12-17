import { PARAM_ID } from '../shared/params/PARAM_ID';
import { isObj } from '../shared/validate/isObj';
import { MAX_TOOLS } from './MAX_TOOLS';
import type { ToolState } from './ToolState';

/** Saved state of stateful tools on a panel: { [toolId]: { count } }. */
export function normalizeToolState(raw: unknown): ToolState {
    const out: ToolState = {};
    if (!isObj(raw)) return out;
    for (const [k, v] of Object.entries(raw)) {
        if (!PARAM_ID.test(k) || Object.keys(out).length >= MAX_TOOLS || !isObj(v)) continue;
        out[k] = typeof v.count === 'number' && Number.isFinite(v.count) ? { count: Math.max(-1e9, Math.min(1e9, v.count)) } : {};
    }
    return out;
}
