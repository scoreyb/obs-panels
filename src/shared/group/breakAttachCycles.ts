import type { Design } from '../design/Design';

/**
 * Remove the attachments of a group that cannot work: to a member that does not exist, to itself, or closing a cycle
 * (A above B above A). The first attachment found closing a cycle is the one dropped. Mutates the designs.
 */
export function breakAttachCycles(members: { memberId: string; design: Design }[]): void {
    const byId = new Map(members.map((m) => [m.memberId, m]));
    for (const m of members) {
        const a = m.design.layout.attach;
        if (a && (a.to === m.memberId || !byId.has(a.to))) delete m.design.layout.attach;
    }
    for (const start of members) {
        const path = new Set<string>();
        let cur: { memberId: string; design: Design } | undefined = start;
        while (cur?.design.layout.attach) {
            path.add(cur.memberId);
            const next = byId.get(cur.design.layout.attach.to);
            if (next && path.has(next.memberId)) {
                delete cur.design.layout.attach;
                break;
            }
            cur = next;
        }
    }
}
