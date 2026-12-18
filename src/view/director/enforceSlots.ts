import type { Phase } from '../../shared/sync/Phase';
import type { WantedPanel } from './WantedPanel';

/**
 * At most one panel of a slot is on air. If several are wanted, the one that is not on screen yet wins (it is the newcomer, so a
 * state written by an older dock that forgot to take the old one off still swaps them). Between several newcomers the last listed
 * wins; when all are on screen already, the first listed stays. A locked panel always wins its slot. Returns a new map; the input is untouched.
 */
export function enforceSlots(wanted: ReadonlyMap<string, WantedPanel>, phaseOf: (id: string) => Phase): Map<string, WantedPanel> {
    const out = new Map(wanted);
    const bySlot = new Map<string, string[]>();
    for (const [id, w] of wanted) {
        if (!w.on || !w.group || !w.slot) continue;
        const key = w.group + '\u0000' + w.slot;
        bySlot.set(key, [...(bySlot.get(key) ?? []), id]);
    }
    for (const ids of bySlot.values()) {
        if (ids.length < 2) continue;
        const fresh = ids.filter((id) => phaseOf(id) === 'off');
        const locked = ids.find((id) => wanted.get(id)!.locked);
        const keep = locked ?? (fresh.length ? fresh[fresh.length - 1] : ids[0]);
        for (const id of ids) if (id !== keep) out.set(id, { ...wanted.get(id)!, on: false });
    }
    return out;
}
