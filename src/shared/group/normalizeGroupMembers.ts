import { MAX_GROUP_MEMBERS } from './MAX_GROUP_MEMBERS';
import type { GroupMember } from './GroupMember';
import { breakAttachCycles } from './breakAttachCycles';
import { normalizeGroupMember } from './normalizeGroupMember';

/** The members of a group: unique ids, at most MAX_GROUP_MEMBERS, no attachment that points nowhere, at itself or round in a circle. */
export function normalizeGroupMembers(raw: unknown): GroupMember[] {
    const seen = new Set<string>();
    const out: GroupMember[] = [];
    (Array.isArray(raw) ? raw : []).slice(0, MAX_GROUP_MEMBERS).forEach((m, i) => {
        const member = normalizeGroupMember(m, 'm' + (i + 1));
        if (seen.has(member.memberId)) return;
        seen.add(member.memberId);
        out.push(member);
    });
    breakAttachCycles(out);
    return out;
}
