import type { AppState } from '../model/AppState';
import type { GroupRef } from './GroupRef';

/** The dock instances (ids) of a group, in dock order. */
export function instancesOf(state: Pick<AppState, 'panels'>, ref: GroupRef): string[] {
    const out: string[] = [];
    for (const p of state.panels) if (p.group && p.group.groupRef.kind === ref.kind && p.group.groupRef.id === ref.id && !out.includes(p.group.instanceId)) out.push(p.group.instanceId);
    return out;
}
