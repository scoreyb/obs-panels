import { isObj } from '../validate/isObj';
import { num } from '../validate/num';
import { oneOf } from '../validate/oneOf';
import { ATTACH_ALIGNS } from './ATTACH_ALIGNS';
import { ATTACH_SIDES } from './ATTACH_SIDES';
import type { DesignAttach } from './DesignAttach';
import { MAX_ATTACH_GAP } from './MAX_ATTACH_GAP';

/** A valid attachment or null. Whether the target exists (or points back at the panel) is judged at group level. */
export function normalizeAttach(raw: unknown): DesignAttach | null {
    if (!isObj(raw) || typeof raw.to !== 'string' || !raw.to || raw.to.length > 100) return null;
    return {
        to: raw.to,
        side: oneOf(raw.side, ATTACH_SIDES, 'above'),
        align: oneOf(raw.align, ATTACH_ALIGNS, 'start'),
        gap: Math.round(num(raw.gap, 0, -MAX_ATTACH_GAP, MAX_ATTACH_GAP) * 100) / 100,
    };
}
