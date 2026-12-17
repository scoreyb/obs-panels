import { isObj } from '../validate/isObj';
import type { DesignRef } from './DesignRef';

/** A design reference of the right shape, or null. Ids are not checked against the presets or the library (a newer build may know more). */
export function normalizeDesignRef(raw: unknown): DesignRef | null {
    if (!isObj(raw) || (raw.kind !== 'preset' && raw.kind !== 'custom') || typeof raw.id !== 'string' || !raw.id || raw.id.length > 100) return null;
    return { kind: raw.kind, id: raw.id };
}
