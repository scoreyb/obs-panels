import type { GroupMember } from '../group/GroupMember';

export interface ParsedGroupFile {
    name: string;
    members: GroupMember[];
}
