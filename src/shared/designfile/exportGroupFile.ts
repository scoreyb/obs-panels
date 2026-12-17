// The .obspanel group file: several designs that sit relative to each other, as JSON.
//   { format: 'obs-panels/group', version: 5, name, members: [{ memberId, name, design, sampleContent, slot? }] }
// A member's design.layout.attach = { to: <memberId>, side, align, gap } puts it against another member.

import type { GroupMember } from '../group/GroupMember';
import { GROUP_FORMAT } from './GROUP_FORMAT';

export function exportGroupFile({ name, members }: { name?: string; members: Pick<GroupMember, 'memberId' | 'name' | 'design' | 'sampleContent' | 'slot'>[] }): string {
    return JSON.stringify({ format: GROUP_FORMAT, version: 5, name: name || 'Untitled group', members: members.map((m) => ({ ...m, sampleContent: m.sampleContent || {} })) }, null, 2);
}
