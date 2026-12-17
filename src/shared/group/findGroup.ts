import type { AppState } from '../model/AppState';
import type { GroupMember } from './GroupMember';
import type { GroupRef } from './GroupRef';
import { getPresetGroup } from './getPresetGroup';

/** The group a reference points to (a built-in or a saved one), or null when it is gone. */
export function findGroup(state: Pick<AppState, 'groups'>, ref: GroupRef): { id: string; name: string; members: GroupMember[] } | null {
    return ref.kind === 'preset' ? getPresetGroup(ref.id) : (state.groups || []).find((g) => g.id === ref.id) || null;
}
