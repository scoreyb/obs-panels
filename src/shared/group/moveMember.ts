/** The members with `memberId` moved one place earlier (-1) or later (1); unchanged at the ends. */
export function moveMember<T extends { memberId: string }>(members: T[], memberId: string, by: -1 | 1): T[] {
    const i = members.findIndex((m) => m.memberId === memberId);
    const j = i + by;
    if (i < 0 || j < 0 || j >= members.length) return members;
    const next = members.slice();
    [next[i], next[j]] = [next[j], next[i]];
    return next;
}
