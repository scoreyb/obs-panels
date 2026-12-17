import type { GroupMember } from './GroupMember';

/** A saved group (the library): panels that are designed to sit relative to each other. */
export interface GroupEntry {
    id: string;
    name: string;
    members: GroupMember[];
    createdAt: number;
}
