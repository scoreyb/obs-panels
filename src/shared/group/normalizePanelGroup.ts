import { isObj } from '../validate/isObj';
import type { PanelGroup } from './PanelGroup';

/** A panel's group membership of the right shape, or null. Ids are not checked against the library (a newer build may know more). */
export function normalizePanelGroup(raw: unknown): PanelGroup | null {
    if (!isObj(raw) || typeof raw.instanceId !== 'string' || !raw.instanceId || typeof raw.memberId !== 'string' || !raw.memberId) return null;
    const ref = raw.groupRef;
    if (!isObj(ref) || (ref.kind !== 'preset' && ref.kind !== 'custom') || typeof ref.id !== 'string' || !ref.id) return null;
    const slot = typeof raw.slot === 'string' ? raw.slot.trim().slice(0, 40) : '';
    return { instanceId: raw.instanceId.slice(0, 100), groupRef: { kind: ref.kind, id: ref.id.slice(0, 100) }, memberId: raw.memberId.slice(0, 100), ...(slot ? { slot } : {}) };
}
