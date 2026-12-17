import type { DesignState } from './DesignState';
import { MAX_STATES } from './MAX_STATES';
import { normalizeDesignState } from './normalizeDesignState';

/** The design's states: those with a valid condition, in order, at most MAX_STATES. */
export function normalizeStates(list: unknown): DesignState[] {
    const out: DesignState[] = [];
    for (const raw of Array.isArray(list) ? list : []) {
        const s = normalizeDesignState(raw);
        if (!s) continue;
        out.push(s);
        if (out.length >= MAX_STATES) break;
    }
    return out;
}
